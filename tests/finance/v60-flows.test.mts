// Uji V6.0: batas wajar kategori, rincian barang, nominal janggal, urutan aktivitas dompet/celengan, teks suara Kak Lumi.
// Jalankan: npx tsx --tsconfig tsconfig.test.json tests/finance/v60-flows.test.mts
import assert from "node:assert/strict";
import { activityOf, byActivity, categoryItems, fairCategoryLimits, fairStatus, fairWeight } from "../../src/lib/finance/insights.ts";
import { checkOddAmount } from "../../src/lib/finance/amount-sanity.ts";
import { speechChunks, toSpeech } from "../../src/lib/lumi-voice.ts";
import { MAX_SAVING_GOALS } from "../../src/lib/finance/savings.ts";
import type { FinTx } from "../../src/lib/finance/types.ts";

let pass = 0, fail = 0;
const t = (name: string, f: () => void) => {
  try { f(); pass++; console.log("  ok  ", name); } catch (e) { fail++; console.log("  GAGAL", name, "\n   ", (e as Error).message.split("\n").slice(0, 6).join("\n    ")); }
};

const U = "u1";
const range = { userId: U, start: "2026-11-01", end: "2026-11-30" };
let seq = 0;
type Tx = FinTx & { items?: { item_name: string; quantity: number; unit_price: number }[]; goalId?: string };
const tx = (p: Partial<Tx>): Tx => ({
  id: `tx-${++seq}`,
  user_id: U,
  type: "expense",
  category: "Makan",
  need_or_want: "need",
  title: "x",
  total_amount: 10_000,
  transaction_date: "2026-11-10",
  created_at: "2026-11-10T00:00:00Z",
  ...p,
});

console.log("Batas wajar per kategori");
t("kategori ber-dompet memakai alokasi dompet dibagi rata", () => {
  const r = fairCategoryLimits({
    categories: [{ name: "Makan", need: true }, { name: "Jajan", need: false }, { name: "Transportasi", need: true }],
    pool: 1_000_000,
    wallets: [{ categories: ["Makan", "Jajan"], allocated: 600_000, type: "operational" }],
  });
  assert.equal(r.Makan, 300_000);
  assert.equal(r.Jajan, 300_000);
  // sisa 400.000 semua untuk Transportasi (satu-satunya kategori tanpa dompet)
  assert.equal(r.Transportasi, 400_000);
});
t("tanpa dompet: dibagi menurut bobot, totalnya = uang yang boleh dipakai", () => {
  const cats = [{ name: "Makan", need: true }, { name: "Transportasi", need: true }, { name: "Hiburan", need: false }];
  const r = fairCategoryLimits({ categories: cats, pool: 1_000_000 });
  const sum = Object.values(r).reduce((s, n) => s + n, 0);
  assert.ok(Math.abs(sum - 1_000_000) <= 2, `total ${sum}`);
  assert.ok(r.Makan > r.Transportasi && r.Transportasi > r.Hiburan);
});
t("dompet brankas / hibah / diarsipkan tidak dipakai", () => {
  const r = fairCategoryLimits({
    categories: [{ name: "Makan", need: true }],
    pool: 500_000,
    wallets: [{ categories: ["Makan"], allocated: 100_000, type: "savings" }, { categories: ["Makan"], allocated: 100_000, type: "operational", archived: true }],
  });
  assert.equal(r.Makan, 500_000);
});
t("status: wajar < 80% ≤ mendekati ≤ 100% < lewat", () => {
  assert.equal(fairStatus(50, 100), "ok");
  assert.equal(fairStatus(80, 100), "near");
  assert.equal(fairStatus(100, 100), "near");
  assert.equal(fairStatus(101, 100), "over");
  assert.equal(fairStatus(10, 0), "none");
  assert.equal(fairWeight("Makan Siang", true), 30);
  assert.equal(fairWeight("Kategori Aneh", false), 4);
});

console.log("Rincian barang per kategori");
t("barang sama digabung, struk tanpa rincian memakai judul, di luar kategori/periode diabaikan", () => {
  const txs = [
    tx({ items: [{ item_name: "Nasi Goreng", quantity: 2, unit_price: 15_000 }, { item_name: "Es Teh", quantity: 1, unit_price: 5_000 }] }),
    tx({ items: [{ item_name: "nasi goreng", quantity: 1, unit_price: 16_000 }] }),
    tx({ title: "Bakso", total_amount: 20_000 }),
    tx({ category: "Jajan", title: "Cilok" }),
    tx({ title: "Lama", transaction_date: "2026-10-31" }),
    tx({ title: "Ditolak", verificationStatus: "rejected" }),
  ];
  const r = categoryItems(txs, { ...range, category: "Makan" });
  assert.deepEqual(r.map((i) => [i.name, i.qty, i.total, i.receipts]), [["Nasi Goreng", 3, 46_000, 2], ["Bakso", 1, 20_000, 1], ["Es Teh", 1, 5_000, 1]]);
});

console.log("Nominal janggal (Kak Lumi)");
t("Rp2 terlalu kecil, disarankan Rp2.000", () => {
  const o = checkOddAmount(2, { kind: "expense" });
  assert.equal(o?.reason, "too_small");
  assert.equal(o?.suggestion, 2000);
});
t("Rp1.550 tidak lazim (receh terkecil Rp100)", () => {
  assert.equal(checkOddAmount(1550)?.reason, "odd_cents");
  assert.equal(checkOddAmount(1550)?.suggestion, 1600);
});
t("lebih besar dari seluruh uang bulanan → kemungkinan kelebihan nol", () => {
  const o = checkOddAmount(15_000_000, { kind: "expense", monthlyBudget: 1_500_000 });
  assert.equal(o?.reason, "over_budget");
  assert.equal(o?.suggestion, 1_500_000);
});
t("nominal wajar lolos; pemasukan besar wajar tidak ditanya", () => {
  assert.equal(checkOddAmount(15_000, { kind: "expense", monthlyBudget: 1_500_000 }), null);
  assert.equal(checkOddAmount(500), null);
  assert.equal(checkOddAmount(2_000_000, { kind: "income", monthlyBudget: 1_500_000 }), null);
  assert.equal(checkOddAmount(0), null);
});

console.log("Aktivitas dompet & celengan (Supervisor)");
t("yang paling sering dipakai siklus ini naik ke atas", () => {
  const txs = [
    tx({ walletId: "w2" }),
    tx({ walletId: "w2", transaction_date: "2026-11-12" }),
    tx({ walletId: "w1" }),
    tx({ walletId: "w3", transaction_date: "2026-10-20" }),
    tx({ type: "saving", goalId: "g2", walletId: "w1" }),
  ];
  const a = activityOf(txs, range);
  assert.equal(a.wallets.w2.count, 2);
  assert.equal(a.wallets.w2.last, "2026-11-12");
  assert.equal(a.wallets.w3, undefined);
  assert.deepEqual(byActivity([{ id: "w1" }, { id: "w2" }, { id: "w3" }], a.wallets).map((x) => x.id), ["w2", "w1", "w3"]);
  assert.deepEqual(byActivity([{ id: "g1" }, { id: "g2" }], a.goals).map((x) => x.id), ["g2", "g1"]);
});

console.log("Lain-lain");
t("teks suara: Rp & persen dibaca wajar", () => {
  assert.equal(toSpeech("Sisa Rp15.000 • 80%"), "Sisa 15000 rupiah , 80 persen");
});
t("suara dipecah per kalimat (tidak terpotong, jeda wajar)", () => {
  assert.deepEqual(speechChunks("Menu pemantauan! Setiap kartu membuka satu halaman. Angka merah artinya menunggu."), ["Menu pemantauan!", "Setiap kartu membuka satu halaman.", "Angka merah artinya menunggu."]);
  const long = speechChunks(`Awal, ${"kata ".repeat(30)}, ${"lagi ".repeat(30)}.`);
  assert.ok(long.length >= 2 && long.every((c) => c.length <= 170), long.join(" | "));
  assert.deepEqual(speechChunks("Sisa Rp15.000 hari ini."), ["Sisa 15000 rupiah hari ini."]);
});
t("rak celengan maksimal 8", () => {
  assert.equal(MAX_SAVING_GOALS, 8);
});

console.log(`\n${pass} lulus, ${fail} gagal`);
if (fail > 0) process.exit(1);

// Uji V5.9: asal dana celengan, alur dana kebutuhan darurat lewat kategori, kategori terboros, dan ikon kategori.
// Jalankan: npx tsx tests/finance/v59-flows.test.mts
import assert from "node:assert/strict";
import { SAVING_QUOTA_SOURCE, checkSavingSource, quotaDeposited, savingSources } from "../../src/lib/finance/savings.ts";
import { grantWalletForCategory, suggestGrantCategory } from "../../src/lib/finance/grants.ts";
import { topSpendCategories } from "../../src/lib/finance/insights.ts";
import { walletSpent } from "../../src/lib/finance/wallets.ts";
import { categoryInfo, isValidIconKey } from "../../src/lib/finance/categories.ts";
import type { FinTx, GrantRequest, SubWallet } from "../../src/lib/finance/types.ts";

let pass = 0, fail = 0;
const t = (name: string, f: () => void) => {
  try { f(); pass++; console.log("  ok  ", name); } catch (e) { fail++; console.log("  GAGAL", name, "\n   ", (e as Error).message.split("\n").slice(0, 6).join("\n    ")); }
};

const U = "u1";
const range = { start: "2026-11-01", end: "2026-11-30" };
let seq = 0;
const tx = (p: Partial<FinTx>): FinTx => ({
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
const wallet = (id: string, type: SubWallet["type"], extra: Partial<SubWallet> = {}): SubWallet & { balance: number } =>
  ({ id, userId: U, key: id, name: `Dompet ${id}`, type, allocated: 100_000, cycleKey: "2026-11", categories: [], createdAt: "", updatedAt: "", balance: 50_000, ...extra }) as SubWallet & { balance: number };

console.log("Asal dana celengan");
t("jatah tabungan berkurang oleh setoran tanpa dompet; setoran tutup buku tidak dihitung", () => {
  const txs = [
    tx({ type: "saving", total_amount: 30_000 }),
    tx({ type: "saving", total_amount: 20_000, walletId: "w1" }),
    tx({ id: "tx-vault-1", type: "saving", total_amount: 99_000 }),
    tx({ type: "saving", total_amount: 5_000, transaction_date: "2026-10-30" }),
    tx({ type: "saving", total_amount: 7_000, verificationStatus: "rejected" }),
  ];
  assert.equal(quotaDeposited(txs, U, range), 30_000);
});
t("daftar sumber: jatah + dompet yang bisa dialokasikan; Brankas/darurat tidak ikut", () => {
  const srcs = savingSources({
    userId: U,
    txs: [tx({ type: "saving", total_amount: 40_000 })],
    range,
    mandatoryNow: 100_000,
    today: "2026-11-15",
    wallets: [wallet("op", "operational"), wallet("vault", "savings"), wallet("g", "grant"), wallet("other", "operational", { userId: "u2" })],
  });
  assert.deepEqual(srcs.map((s) => s.id), [SAVING_QUOTA_SOURCE, "op"]);
  assert.equal(srcs[0].available, 60_000);
  assert.equal(srcs[1].available, 50_000);
});
t("dompet terkunci / kosong ditandai tidak bisa dipilih; jatah habis juga", () => {
  const srcs = savingSources({
    userId: U,
    txs: [tx({ type: "saving", total_amount: 100_000 })],
    range,
    mandatoryNow: 100_000,
    today: "2026-11-15",
    wallets: [wallet("lock", "commitment", { isLocked: true, lockUntil: "2026-12-01" }), wallet("empty", "operational", { balance: 0 })],
  });
  assert.ok(srcs.every((s) => s.disabledReason));
  assert.equal(srcs.find((s) => s.id === "lock")!.available, 0);
});
t("setoran melebihi sumber ditolak, nominal 0 ditolak, sumber kosong ditolak", () => {
  const src = { id: "op", label: "Dompet op", available: 50_000, hint: "" };
  assert.equal(checkSavingSource(src, 50_000), null);
  assert.match(checkSavingSource(src, 50_001)!, /hanya tersedia/);
  assert.match(checkSavingSource(src, 0)!, /lebih dari/);
  assert.match(checkSavingSource(undefined, 10)!, /Pilih/);
});
t("setoran dari dompet mengurangi saldo dompet itu", () => {
  const w = wallet("op", "operational");
  const spent = walletSpent(w, [tx({ walletId: "op", total_amount: 10_000 }), tx({ type: "saving", walletId: "op", total_amount: 15_000 }), tx({ type: "saving", total_amount: 99_000 })], range);
  assert.equal(spent, 25_000);
});

console.log("Dana kebutuhan darurat");
const grant = (p: Partial<GrantRequest>): GrantRequest => ({
  id: "g1",
  userId: U,
  title: "Buku praktikum",
  category: "Kebutuhan Kuliah",
  items: [],
  requestedAmount: 200_000,
  note: "",
  status: "disbursed",
  approvedAmount: 200_000,
  createdAt: "",
  updatedAt: "",
  ...p,
});
const gw = (balance: number, extra: Partial<SubWallet> = {}) => wallet("sw-u1-grant-g1", "grant", { linkedGrantId: "g1", balance, ...extra });
t("belanja berkategori sama dibayar dari dana darurat selama saldonya cukup", () => {
  const w = grantWalletForCategory({ wallets: [gw(150_000)], grants: [grant({})], userId: U, category: "Kebutuhan Kuliah", amount: 120_000 });
  assert.equal(w?.id, "sw-u1-grant-g1");
});
t("saldo kurang / kategori lain / belum cair / sudah selesai → dompet biasa", () => {
  const base = { userId: U, category: "Kebutuhan Kuliah", amount: 120_000 };
  assert.equal(grantWalletForCategory({ ...base, wallets: [gw(100_000)], grants: [grant({})] }), undefined);
  assert.equal(grantWalletForCategory({ ...base, category: "Makan", wallets: [gw(150_000)], grants: [grant({})] }), undefined);
  assert.equal(grantWalletForCategory({ ...base, wallets: [gw(150_000)], grants: [grant({ status: "pending" })] }), undefined);
  assert.equal(grantWalletForCategory({ ...base, wallets: [gw(150_000)], grants: [grant({ status: "settled" })] }), undefined);
  assert.equal(grantWalletForCategory({ ...base, amount: 0, wallets: [gw(150_000)], grants: [grant({})] }), undefined);
});
t("dana darurat milik orang lain tidak dipakai", () => {
  assert.equal(grantWalletForCategory({ wallets: [gw(150_000, { userId: "u2" })], grants: [grant({})], userId: U, category: "Kebutuhan Kuliah", amount: 10 }), undefined);
});
t("saran kategori pengajuan: kuliah dulu, lalu kegiatan, lalu bermain", () => {
  assert.equal(suggestGrantCategory(["Makan", "Main & Hiburan", "Kegiatan Organisasi", "Kebutuhan Kuliah"]), "Kebutuhan Kuliah");
  assert.equal(suggestGrantCategory(["Makan", "Main & Hiburan", "Acara Organisasi"]), "Acara Organisasi");
  assert.equal(suggestGrantCategory(["Makan", "Hobi"]), "Hobi");
  assert.equal(suggestGrantCategory(["Makan"]), "Makan");
  assert.equal(suggestGrantCategory([]), undefined);
});

console.log("Kategori terboros (Supervisor)");
t("urut dari terbesar, porsi persen, tabungan & pemasukan & di luar periode tidak dihitung", () => {
  const txs = [
    tx({ category: "Makan", total_amount: 60_000 }),
    tx({ category: "Makan", total_amount: 20_000 }),
    tx({ category: "Kuliah", total_amount: 20_000, linkedGrantId: "g1" }),
    tx({ type: "saving", category: "Tabungan", total_amount: 500_000 }),
    tx({ type: "income", category: "Uang Saku", total_amount: 900_000 }),
    tx({ category: "Makan", total_amount: 70_000, transaction_date: "2026-10-31" }),
    tx({ category: "Jajan", total_amount: 50_000, verificationStatus: "rejected" }),
    tx({ user_id: "u2", category: "Jajan", total_amount: 50_000 }),
  ];
  const r = topSpendCategories(txs, { userId: U, ...range });
  assert.equal(r.total, 100_000);
  assert.deepEqual(r.items.map((c) => [c.category, c.total, c.share, c.count]), [["Makan", 80_000, 80, 2], ["Kuliah", 20_000, 20, 1]]);
  assert.equal(r.items[1].grantFunded, 20_000);
});
t("batas jumlah item; sisanya diringkas", () => {
  const txs = ["A", "B", "C", "D"].map((c, i) => tx({ category: c, total_amount: (4 - i) * 1000 }));
  const r = topSpendCategories(txs, { userId: U, ...range, limit: 2 });
  assert.deepEqual(r.items.map((c) => c.category), ["A", "B"]);
  assert.equal(r.others, 2);
  assert.equal(r.othersTotal, 3000);
});

console.log("Ikon kategori");
t("kode ikon valid hanya c:/g: + huruf kecil", () => {
  assert.ok(isValidIconKey("c:cat_food"));
  assert.ok(isValidIconKey("g:piggy"));
  assert.ok(!isValidIconKey("x:piggy"));
  assert.ok(!isValidIconKey("c:Cat"));
  assert.ok(!isValidIconKey("c:"));
  assert.ok(!isValidIconKey("javascript:alert(1)"));
});
t("ikon pilihan ikut terbawa ke info kategori", () => {
  const info = categoryInfo({ custom: [], hidden: [], icons: { Makan: "g:piggy" } }, "Makan");
  assert.equal(info.icon, "g:piggy");
});

console.log(`\n${pass} lulus, ${fail} gagal`);
if (fail > 0) process.exit(1);

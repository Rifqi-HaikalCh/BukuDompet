// Uji V5.8: kategori yang bisa diketik, kategori buatan sendiri, dan kategori terhubung ke dompet.
// Jalankan: npx tsx tests/finance/v58-categories.test.mts
import assert from "node:assert/strict";
import {
  MAX_CUSTOM_CATEGORIES,
  categoriesFor,
  categoryOwners,
  hiddenDefaults,
  searchCategories,
  suggestCategoryForItem,
  validateCategoryName,
  validateWalletCategories,
  walletOfCategory,
  type CategorySet,
} from "../../src/lib/finance/categories.ts";
import type { SubWallet } from "../../src/lib/finance/types.ts";

let pass = 0, fail = 0;
const t = (name: string, f: () => void) => {
  try { f(); pass++; console.log("  ok  ", name); } catch (e) { fail++; console.log("  GAGAL", name, "\n   ", (e as Error).message.split("\n").slice(0, 6).join("\n    ")); }
};

const U = "u1";
const set: Pick<CategorySet, "custom" | "hidden"> = {
  custom: [
    { name: "Laundry", kind: "expense", group: "need", color: "#38B6FF", createdAt: "2026-11-01" },
    { name: "Jualan Kue", kind: "income", color: "#58CC02", createdAt: "2026-11-01" },
  ],
  hidden: ["Nongkrong"],
};
const wallet = (id: string, categories: string[], extra: Partial<SubWallet> = {}): SubWallet =>
  ({ id, userId: U, key: id, name: `Dompet ${id}`, type: "spend", allocated: 0, cycleKey: "2026-11", categories, ...extra }) as SubWallet;

console.log("Daftar kategori");
t("bawaan yang disembunyikan hilang, buatan sendiri ikut per jenis", () => {
  const exp = categoriesFor(set, "expense").map((c) => c.name);
  assert.ok(exp.includes("Laundry"));
  assert.ok(!exp.includes("Nongkrong"));
  assert.ok(!exp.includes("Jualan Kue"));
  assert.ok(categoriesFor(set, "income").some((c) => c.name === "Jualan Kue" && c.group === "income"));
  assert.deepEqual(hiddenDefaults(set, "expense").map((c) => c.name), ["Nongkrong"]);
});
t("nama kategori: kosong, kembar (beda huruf besar), bawaan tersembunyi, batas jumlah", () => {
  assert.ok(validateCategoryName("  ", set));
  assert.match(validateCategoryName("laundry", set) ?? "", /sudah ada/);
  assert.match(validateCategoryName("nongkrong", set) ?? "", /sembunyikan/);
  assert.match(validateCategoryName("x".repeat(25), set) ?? "", /maksimal/);
  assert.equal(validateCategoryName("Hewan Peliharaan", set), null);
  const full = { custom: Array.from({ length: MAX_CUSTOM_CATEGORIES }, (_, i) => ({ name: `K${i}`, kind: "expense" as const, color: "#000", createdAt: "" })), hidden: [] };
  assert.match(validateCategoryName("Baru", full) ?? "", /maksimal/);
});

console.log("Rekomendasi saat mengetik");
t("awal nama di urutan pertama, kata kunci ikut ditemukan", () => {
  const opts = categoriesFor(set, "expense");
  assert.equal(searchCategories(opts, "trans")[0].name, "Transportasi");
  assert.equal(searchCategories(opts, "grab")[0].name, "Transportasi");
  assert.equal(searchCategories(opts, "laun")[0].name, "Laundry");
  assert.equal(searchCategories(opts, "").length, opts.length);
  assert.equal(searchCategories(opts, "zzzz").length, 0);
});
t("nama barang menebak kategori, termasuk kategori buatan sendiri", () => {
  const opts = categoriesFor(set, "expense");
  assert.equal(suggestCategoryForItem("Grab ke kampus", opts), "Transportasi");
  assert.equal(suggestCategoryForItem("Es teh manis", opts), "Kopi/Minuman");
  assert.equal(suggestCategoryForItem("Laundry kiloan", opts), "Laundry");
  assert.equal(suggestCategoryForItem("ab", opts), undefined);
  assert.equal(suggestCategoryForItem("Barang misterius", opts), undefined);
});

console.log("Kategori ↔ dompet");
const wallets = [
  wallet("a", ["Makan Pokok", "Laundry"], { incomeCategories: ["Jualan Kue"] }),
  wallet("b", ["Transportasi"]),
  wallet("s", ["Kopi/Minuman"], { type: "savings" }),
  wallet("z", ["Tagihan"], { archived: true }),
  wallet("o", ["Tagihan"], { userId: "lain" }),
];
t("dompet pemegang kategori ditemukan tepat, tanpa tebakan", () => {
  assert.equal(walletOfCategory(wallets, U, "Laundry", "expense")?.id, "a");
  assert.equal(walletOfCategory(wallets, U, "Jualan Kue", "income")?.id, "a");
  assert.equal(walletOfCategory(wallets, U, "Kopi/Minuman", "expense"), undefined, "celengan tidak memegang kategori");
  assert.equal(walletOfCategory(wallets, U, "Tagihan", "expense"), undefined, "dompet arsip & milik orang lain diabaikan");
  assert.equal(categoryOwners(wallets, U, "expense").size, 3);
});
t("satu kategori hanya boleh masuk satu dompet", () => {
  const base = { wallets, userId: U, set, income: [] as string[] };
  assert.match(validateWalletCategories({ ...base, walletId: "b", expense: ["Transportasi", "Laundry"] }) ?? "", /sudah dipakai Dompet a/);
  assert.equal(validateWalletCategories({ ...base, walletId: "b", expense: ["Transportasi", "Tagihan"] }), null);
  assert.match(validateWalletCategories({ ...base, walletId: "b", expense: ["Nongkrong"] }) ?? "", /tidak dikenal/);
  assert.match(validateWalletCategories({ ...base, walletId: "b", expense: ["Tagihan", "Tagihan"] }) ?? "", /dua kali/);
  assert.match(validateWalletCategories({ ...base, walletId: "b", expense: [], income: ["Jualan Kue"] }) ?? "", /sudah dipakai/);
  assert.match(validateWalletCategories({ ...base, walletId: "s", expense: [] }) ?? "", /tidak bisa/);
});

console.log(`\n${pass} lulus, ${fail} gagal`);
if (fail > 0) process.exit(1);

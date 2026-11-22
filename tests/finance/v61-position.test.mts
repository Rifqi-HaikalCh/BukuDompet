// Uji V6.1: posisi uang (anggaran, uang diterima, saldo catatan, saldo rekening terakhir dicek).
// Jalankan: npx tsx --tsconfig tsconfig.test.json tests/finance/v61-position.test.mts
import assert from "node:assert/strict";
import { moneyPosition } from "../../src/lib/finance/position.ts";
import type { CashReconciliation, FinTx } from "../../src/lib/finance/types.ts";

let pass = 0, fail = 0;
const t = (name: string, f: () => void) => {
  try { f(); pass++; console.log("  ok  ", name); } catch (e) { fail++; console.log("  GAGAL", name, "\n   ", (e as Error).message.split("\n").slice(0, 6).join("\n    ")); }
};

const U = "u1";
let seq = 0;
const tx = (p: Partial<FinTx>): FinTx => ({
  id: `tx-${++seq}`, user_id: U, type: "expense", category: "Makan", need_or_want: "need", title: "x",
  total_amount: 10_000, transaction_date: "2026-11-10", created_at: "2026-11-10T00:00:00Z", ...p,
} as FinTx);
const rec = (date: string, actualCash: number, difference: number, createdAt = `${date}T10:00:00Z`): CashReconciliation => ({
  id: `rec-${date}-${createdAt}`, userId: U, date, recordedCash: actualCash - difference, actualCash, difference, createdAt, updatedAt: createdAt,
});
const range = { start: "2026-11-01", end: "2026-11-30" };

// Kasus Tiara: anggaran 2.250.000, baru diterima 1.300.000, keluar 1.102.203.
const tiara = [
  tx({ type: "income", total_amount: 500_000, transaction_date: "2026-11-06" }),
  tx({ type: "income", total_amount: 300_000, transaction_date: "2026-11-10" }),
  tx({ type: "income", total_amount: 500_000, transaction_date: "2026-11-11" }),
  tx({ total_amount: 1_102_203, transaction_date: "2026-11-12" }),
];

t("kasus Tiara: sisa anggaran ≠ uang di tangan", () => {
  const p = moneyPosition({ userId: U, budget: 2_250_000, range, today: "2026-11-22", txs: tiara, wallets: [], reconciliations: [] });
  assert.equal(p.received, 1_300_000);
  assert.equal(p.notYetReceived, 950_000);
  assert.equal(p.spent, 1_102_203);
  assert.equal(p.budgetLeft, 1_147_797);
  assert.equal(p.expectedCash, 197_797);
  assert.equal(p.lastCheck, null);
});

t("pemasukan bulan lalu ikut saldo catatan, tidak ikut uang diterima bulan ini", () => {
  const p = moneyPosition({ userId: U, budget: 1_000_000, range, today: "2026-11-22", txs: [tx({ type: "income", total_amount: 200_000, transaction_date: "2026-10-28" })], wallets: [], reconciliations: [] });
  assert.equal(p.received, 0);
  assert.equal(p.expectedCash, 200_000);
  assert.equal(p.notYetReceived, 1_000_000);
});

t("pemasukan ditolak tidak dihitung; yang menunggu dihitung dan dipisah", () => {
  const p = moneyPosition({
    userId: U, budget: 500_000, range, today: "2026-11-22", wallets: [], reconciliations: [],
    txs: [
      tx({ type: "income", total_amount: 100_000, verificationStatus: "rejected" }),
      tx({ type: "income", total_amount: 150_000, verificationStatus: "pending_supervisor" }),
      tx({ type: "income", total_amount: 50_000, verificationStatus: "verified" }),
    ],
  });
  assert.equal(p.received, 200_000);
  assert.equal(p.receivedPending, 150_000);
});

t("uang diterima melebihi anggaran: belum diterima = 0", () => {
  const p = moneyPosition({ userId: U, budget: 100_000, range, today: "2026-11-22", txs: [tx({ type: "income", total_amount: 300_000 })], wallets: [], reconciliations: [] });
  assert.equal(p.notYetReceived, 0);
});

t("cek saldo terakhir: yang terbaru dipakai, umur & basi dihitung", () => {
  const p = moneyPosition({
    userId: U, budget: 0, range, today: "2026-11-22", txs: [], wallets: [],
    reconciliations: [rec("2026-11-10", 190_000, -5_000), rec("2026-11-14", 192_797, -5_000), { ...rec("2026-11-20", 1, 1), userId: "lain" }],
  });
  assert.deepEqual(p.lastCheck, { date: "2026-11-14", actualCash: 192_797, difference: -5_000, daysAgo: 8, stale: true });
});

t("dua cek di hari yang sama: yang dibuat paling akhir", () => {
  const p = moneyPosition({
    userId: U, budget: 0, range, today: "2026-11-14", txs: [], wallets: [],
    reconciliations: [rec("2026-11-14", 100, 0, "2026-11-14T12:00:00Z"), rec("2026-11-14", 90, -10, "2026-11-14T08:00:00Z")],
  });
  assert.equal(p.lastCheck?.actualCash, 100);
  assert.equal(p.lastCheck?.stale, false);
});

console.log(`\n${pass} lulus, ${fail} gagal`);
if (fail) process.exit(1);

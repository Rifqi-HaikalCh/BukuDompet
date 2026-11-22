/**
 * Posisi uang bulan ini (V6.1). Murni: menjawab empat pertanyaan yang sering tertukar.
 *  1. Anggaran bulan ini        → janji orang tua untuk siklus ini.
 *  2. Uang sudah diterima       → pemasukan yang benar-benar dicatat di siklus ini.
 *  3. Saldo menurut catatan     → semua pemasukan − pengeluaran − tabungan (seluruh waktu).
 *  4. Saldo rekening terakhir   → angka nyata yang terakhir dicek lewat "Cocokkan Saldo Nyata".
 * "Sisa anggaran" (anggaran − pengeluaran) BUKAN uang di tangan: sebagian anggaran mungkin belum diberikan.
 */
import type { CashReconciliation, FinTx, SubWallet } from "./types";
import { cycleTotals, isCounted, recordedCash, type DateRange } from "./ledger";

export interface MoneyPosition {
  budget: number;
  received: number;
  /** Bagian dari `received` yang masih menunggu persetujuan Supervisor. */
  receivedPending: number;
  notYetReceived: number;
  spent: number;
  /** Anggaran − pengeluaran. Hanya batas, bukan uang yang ada. */
  budgetLeft: number;
  /** Saldo menurut catatan (seluruh waktu, di luar dompet hibah). */
  expectedCash: number;
  lastCheck: null | {
    date: string;
    actualCash: number;
    /** Selisih saat dicek (nyata − catatan). Negatif = ada uang keluar yang tidak tercatat. */
    difference: number;
    daysAgo: number;
    /** Cek sudah lebih dari 7 hari: sebaiknya dicek ulang. */
    stale: boolean;
  };
}

const dayNum = (d: string) => Math.floor(Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) / 86_400_000);

export function moneyPosition(i: {
  userId: string;
  budget: number;
  range: DateRange;
  today: string;
  txs: readonly FinTx[];
  wallets: readonly SubWallet[];
  reconciliations: readonly CashReconciliation[];
}): MoneyPosition {
  const mine = i.wallets.filter((w) => w.userId === i.userId);
  const t = cycleTotals(i.txs, i.userId, i.range, mine);
  const receivedPending = i.txs
    .filter((x) => x.user_id === i.userId && x.type === "income" && isCounted(x) && x.verificationStatus === "pending_supervisor")
    .filter((x) => x.transaction_date >= i.range.start && x.transaction_date <= i.range.end)
    .reduce((s, x) => s + (Number(x.total_amount) || 0), 0);
  const last = i.reconciliations
    .filter((r) => r.userId === i.userId)
    .reduce<CashReconciliation | null>((a, r) => (!a || r.date > a.date || (r.date === a.date && r.createdAt > a.createdAt) ? r : a), null);
  const daysAgo = last ? Math.max(0, dayNum(i.today) - dayNum(last.date)) : 0;
  return {
    budget: i.budget,
    received: t.income,
    receivedPending,
    notYetReceived: Math.max(0, i.budget - t.income),
    spent: t.ownSpent,
    budgetLeft: i.budget - t.ownSpent,
    expectedCash: recordedCash(i.txs, i.userId, mine),
    lastCheck: last ? { date: last.date, actualCash: last.actualCash, difference: last.difference, daysAgo, stale: daysAgo > 7 } : null,
  };
}

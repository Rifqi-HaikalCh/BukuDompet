/**
 * Perbandingan bulanan (V5.8): pemasukan, pengeluaran, dan uang yang ditabung tiap bulan kalender.
 * Murni: dipakai kartu "Pantau Tiap Bulan" di Ringkasan Kas dan dapat diuji.
 */
import { isCounted, netAmount } from "./ledger";
import type { FinTx } from "./types";

export interface MonthStat {
  /** YYYY-MM */
  key: string;
  label: string;
  income: number;
  expense: number;
  saved: number;
  /** pemasukan - pengeluaran - tabungan (bisa negatif). */
  left: number;
  txCount: number;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

export function monthKeyShiftBy(key: string, delta: number): string {
  const [y, m] = key.split("-").map(Number);
  const idx = y * 12 + (m - 1) + delta;
  return `${Math.floor(idx / 12)}-${String((idx % 12) + 1).padStart(2, "0")}`;
}

export function monthLabel(key: string, long = false): string {
  const [y, m] = key.split("-").map(Number);
  const name = MONTHS[(m || 1) - 1];
  return long ? `${name} ${y}` : `${name} ${String(y).slice(2)}`;
}

/** `count` bulan berakhir di `endKey`, urut dari yang terlama. Pengeluaran hibah tidak dihitung; penyesuaian kas ikut. */
export function monthlyTrend(txs: readonly FinTx[], userId: string, endKey: string, count = 6): MonthStat[] {
  const keys = Array.from({ length: count }, (_, i) => monthKeyShiftBy(endKey, i - (count - 1)));
  const map = new Map<string, MonthStat>(keys.map((k) => [k, { key: k, label: monthLabel(k), income: 0, expense: 0, saved: 0, left: 0, txCount: 0 }]));
  for (const t of txs) {
    if (t.user_id !== userId || !isCounted(t)) continue;
    const row = map.get(t.transaction_date.slice(0, 7));
    if (!row) continue;
    const amt = Number(t.total_amount) || 0;
    row.txCount += 1;
    if (t.type === "income") row.income += amt;
    else if (t.type === "saving") row.saved += amt;
    else if (t.type === "expense") {
      if (!t.linkedGrantId) row.expense += netAmount(t);
    } else if (t.type === "adjustment") row.expense += t.adjustmentDirection === "gain" ? -amt : amt;
  }
  for (const r of map.values()) r.left = r.income - r.expense - r.saved;
  return keys.map((k) => map.get(k)!);
}

/** Selisih persen terhadap bulan sebelumnya; null bila pembanding 0. */
export function deltaPct(now: number, before: number): number | null {
  if (!(before > 0)) return null;
  return Math.round(((now - before) / before) * 100);
}

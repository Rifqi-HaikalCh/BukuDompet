/**
 * Aturan edit/hapus transaksi (Versi 5.4) dan catat tanggal lampau (Versi 5.7).
 * Hanya pemilik akun yang boleh mengubah, kapan pun tanggalnya (V5.8), dan hanya pemasukan/pengeluaran biasa.
 * Tabungan Celengan dan pemasukan hasil pencairan Poin dibuat sistem sehingga dikunci agar saldo celengan
 * dan tiket tidak melenceng.
 */
import { addDaysStr } from "@/lib/dates";
import type { TransactionRecord } from "@/lib/spending-detective";

export const TX_TITLE_MAX = 80;

/** Seberapa jauh ke belakang catatan boleh diisi (hari). Setahun penuh, untuk akun baru yang menyusul mencatat bulan-bulan lalu. */
export const MAX_BACKDATE_DAYS = 366;

/** Tanggal paling awal yang boleh dipilih untuk catatan tanggal lampau. */
export function earliestBackdate(todayStr: string): string {
  return addDaysStr(todayStr, -MAX_BACKDATE_DAYS);
}

/**
 * Tanggal yang dipakai untuk catatan baru. Tanggal masa depan atau di luar batas dikembalikan ke hari ini
 * (tidak pernah melempar galat); `backdated` true bila tanggalnya sudah lewat dan valid.
 */
export function resolveRecordDate(requested: string | undefined, todayStr: string): { date: string; backdated: boolean } {
  if (!requested || !/^\d{4}-\d{2}-\d{2}$/.test(requested)) return { date: todayStr, backdated: false };
  if (requested >= todayStr) return { date: todayStr, backdated: false };
  if (requested < earliestBackdate(todayStr)) return { date: todayStr, backdated: false };
  return { date: requested, backdated: true };
}

/**
 * Alasan transaksi tidak bisa diubah, atau `null` bila boleh.
 * V5.8: tidak ada lagi kunci per tanggal. Catatan kapan pun boleh diubah/dihapus pemiliknya, karena poin & XP
 * yang sudah didapat tidak ikut berubah (mengedit tidak bisa dipakai untuk menambang poin).
 * `todayStr` dipertahankan agar pemanggil lama tetap kompatibel.
 */
export function transactionLockReason(
  tx: Pick<TransactionRecord, "id" | "user_id" | "type" | "transaction_date"> & Partial<Pick<TransactionRecord, "backdated" | "created_at">>,
  ownerId: string,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _todayStr?: string
): string | null {
  if (tx.user_id !== ownerId) return "Hanya pemilik catatan yang bisa mengubahnya.";
  if (tx.type === "saving") return "Tabungan dikelola dari menu Celengan.";
  if (tx.id.startsWith("tx-cashout-")) return "Pemasukan dari pencairan Poin dibuat otomatis dan tidak bisa diubah.";
  return null;
}

export function rewardLedgerKey(userId: string, dateStr: string): string {
  return `${userId}:${dateStr}`;
}

/**
 * Asal dana celengan (V5.9, khusus pengguna kas — Anak SD tetap memakai alur koin sederhana).
 * Uang yang masuk celengan tidak boleh "muncul tiba-tiba": setiap setoran harus diambil dari salah satu sumber:
 *   1. `quota`   — jatah tabungan wajib siklus ini (uang yang sejak awal disisihkan, belum dibagi ke dompet).
 *                  Hanya sisa jatah yang belum disetor yang bisa dipakai.
 *   2. `<walletId>` — saldo dompet kebutuhan (operasional / darurat / komitmen). Setoran dicatat sebagai transaksi
 *                  `saving` bertanda `walletId`, sehingga saldo dompet itu ikut berkurang (lihat `walletSpent`).
 * Murni: tanpa React / store.
 */
import { inRange, isCounted, type DateRange } from "./ledger";
import { isAllocatable, isWalletLocked } from "./wallets";
import type { FinTx, SubWallet } from "./types";

/** V6.0: jumlah celengan impian maksimal per orang (muat di rak: 4 kolom × 2 rak di desktop, 2 × 4 di ponsel). */
export const MAX_SAVING_GOALS = 8;

export const SAVING_QUOTA_SOURCE = "quota";

/** Setoran dari jatah tabungan wajib dalam rentang siklus (tanpa `walletId`, tanpa setoran otomatis tutup buku). */
export function quotaDeposited(txs: readonly FinTx[], userId: string, range: DateRange): number {
  let sum = 0;
  for (const t of txs) {
    if (t.user_id !== userId || t.type !== "saving" || t.walletId || !isCounted(t) || !inRange(t.transaction_date, range)) continue;
    if (t.id.startsWith("tx-vault")) continue; // sisa bulan lalu yang dibawa tutup buku, bukan dari jatah bulan ini
    sum += Number(t.total_amount) || 0;
  }
  return sum;
}

export interface SavingSource {
  id: string;
  label: string;
  /** Nominal maksimum yang bisa disetor dari sumber ini sekarang. */
  available: number;
  hint: string;
  disabledReason?: string;
}

export function savingSources(a: {
  userId: string;
  txs: readonly FinTx[];
  range: DateRange;
  mandatoryNow: number;
  wallets: readonly (SubWallet & { balance: number })[];
  today: string;
}): SavingSource[] {
  const quotaLeft = Math.max(0, Math.round(a.mandatoryNow - quotaDeposited(a.txs, a.userId, a.range)));
  const out: SavingSource[] = [
    {
      id: SAVING_QUOTA_SOURCE,
      label: "Jatah tabungan bulan ini",
      available: quotaLeft,
      hint: "Uang yang sudah disisihkan untuk menabung sejak awal bulan.",
      ...(quotaLeft <= 0 ? { disabledReason: "Jatah tabungan bulan ini sudah disetor semua." } : {}),
    },
  ];
  for (const w of a.wallets) {
    if (w.userId !== a.userId || !isAllocatable(w)) continue;
    const locked = isWalletLocked(w, a.today);
    const bal = Math.max(0, Math.round(w.balance));
    out.push({
      id: w.id,
      label: w.name,
      available: locked ? 0 : bal,
      hint: "Sisihkan dari saldo dompet ini.",
      ...(locked ? { disabledReason: "Dompet ini terkunci sampai jatuh tempo." } : bal <= 0 ? { disabledReason: "Saldo dompet ini kosong." } : {}),
    });
  }
  return out;
}

export function checkSavingSource(source: SavingSource | undefined, amount: number): string | null {
  if (!source) return "Pilih dari mana uang tabungan ini diambil.";
  if (!(amount > 0) || !Number.isFinite(amount)) return "Nominal harus lebih dari Rp0.";
  if (source.disabledReason) return source.disabledReason;
  if (amount > source.available) return `${source.label} hanya tersedia Rp${source.available.toLocaleString("id-ID")}.`;
  return null;
}

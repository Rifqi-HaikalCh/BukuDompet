/**
 * Cek nominal janggal (V6.0) sebelum catatan disimpan. Kak Lumi meminta konfirmasi bila angkanya tidak lazim,
 * misalnya Rp2 (tidak ada barang seharga itu) atau Rp15.000.000 untuk jajan (kemungkinan kelebihan nol).
 * Murni: tidak ada React / store.
 */
export type OddReason = "too_small" | "odd_cents" | "too_big" | "over_budget";

export interface OddAmount {
  reason: OddReason;
  /** Kalimat Kak Lumi untuk pengguna. */
  message: string;
  /** Saran nominal (mis. dikali 1.000 atau dibagi 10). */
  suggestion?: number;
}

const rp = (n: number) => `Rp${Math.round(n).toLocaleString("id-ID")}`;

/** Harga satuan termurah yang masih wajar di Indonesia (permen / parkir). */
export const MIN_PLAUSIBLE = 500;

export function checkOddAmount(amount: number, a: { kind: "expense" | "income" | "saving"; monthlyBudget?: number; label?: string } = { kind: "expense" }): OddAmount | null {
  const n = Math.round(Number(amount));
  if (!(n > 0)) return null;
  const what = a.label ? `${a.label} ` : "";
  if (n < MIN_PLAUSIBLE) {
    const s = n * 1000;
    return {
      reason: "too_small",
      message: `Nominal ${what}${rp(n)} terlalu kecil. Hampir tidak ada barang seharga itu. Mungkin maksudmu ${rp(s)}?`,
      suggestion: s,
    };
  }
  if (n < 10_000 && n % 100 !== 0) {
    const s = Math.round(n / 100) * 100;
    return {
      reason: "odd_cents",
      message: `${rp(n)} tidak lazim karena uang receh terkecil Rp100. Mungkin maksudmu ${rp(s)}?`,
      suggestion: s,
    };
  }
  const budget = Math.max(0, a.monthlyBudget ?? 0);
  if (a.kind === "expense" && budget > 0 && n > budget) {
    const s = n % 10 === 0 ? n / 10 : undefined;
    return {
      reason: "over_budget",
      message: `${rp(n)} lebih besar dari seluruh uang bulananmu (${rp(budget)}). Apakah ada kelebihan angka nol?`,
      suggestion: s,
    };
  }
  if (n >= 50_000_000 && a.kind !== "income") {
    return { reason: "too_big", message: `${rp(n)} besar sekali. Pastikan tidak ada angka nol yang berlebih ya.`, suggestion: n / 10 };
  }
  if (n >= 100_000_000) {
    return { reason: "too_big", message: `Pemasukan ${rp(n)} besar sekali. Pastikan tidak ada angka nol yang berlebih ya.`, suggestion: n / 10 };
  }
  return null;
}

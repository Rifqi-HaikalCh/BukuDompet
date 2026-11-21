/**
 * Ringkasan untuk Supervisor (V5.9): kategori pengeluaran terbesar dalam satu periode.
 * Murni: tanpa React / store. Tabungan (`saving`) dan uang masuk tidak dihitung sebagai pengeluaran.
 */
import { isCounted } from "./ledger";
import type { FinTx } from "./types";

export interface CategorySpend {
  category: string;
  total: number;
  count: number;
  /** Porsi dari seluruh pengeluaran periode ini (0–100, dibulatkan). */
  share: number;
  /** Bagian yang dibayar dari dana kebutuhan darurat (hibah). */
  grantFunded: number;
  need: boolean;
}

export interface TopCategories {
  total: number;
  items: CategorySpend[];
  /** Jumlah kategori lain di luar `items`. */
  others: number;
  othersTotal: number;
}

export function topSpendCategories(txs: readonly FinTx[], a: { userId: string; start: string; end: string; limit?: number }): TopCategories {
  const map = new Map<string, CategorySpend>();
  let total = 0;
  for (const t of txs) {
    if (t.user_id !== a.userId || t.type !== "expense") continue;
    if (!isCounted(t)) continue;
    const d = t.transaction_date;
    if (d < a.start || d > a.end) continue;
    const amt = Number(t.total_amount) || 0;
    if (amt <= 0) continue;
    const key = t.category || "Lainnya";
    const cur = map.get(key) ?? { category: key, total: 0, count: 0, share: 0, grantFunded: 0, need: t.need_or_want === "need" };
    cur.total += amt;
    cur.count += 1;
    if (t.linkedGrantId) cur.grantFunded += amt;
    map.set(key, cur);
    total += amt;
  }
  const all = [...map.values()].sort((x, y) => y.total - x.total || x.category.localeCompare(y.category));
  for (const c of all) c.share = total > 0 ? Math.round((c.total / total) * 100) : 0;
  const limit = Math.max(1, a.limit ?? 5);
  const items = all.slice(0, limit);
  const rest = all.slice(limit);
  return { total, items, others: rest.length, othersTotal: rest.reduce((s, c) => s + c.total, 0) };
}

/* ───────────── Batas wajar per kategori (V6.0) ───────────── */

/** Bobot kebiasaan belanja mahasiswa/pekerja muda: dipakai bila kategori belum punya dompet ber-alokasi. */
const FAIR_WEIGHTS: [RegExp, number][] = [
  [/makan|minum|konsumsi|dapur|groceries|sembako/i, 30],
  [/kos|kost|sewa|kontrak|tagihan|listrik|\bair\b/i, 25],
  [/transport|bensin|ojek|parkir|\bbus\b|kendaraan|motor/i, 12],
  [/kuliah|kampus|sekolah|pendidikan|buku|belajar|kursus|praktikum/i, 12],
  [/sehat|obat|dokter|klinik/i, 6],
  [/jajan|snack|kopi|camilan/i, 6],
  [/main|hiburan|hobi|game|nonton|rekreasi/i, 6],
  [/pulsa|internet|kuota|wifi/i, 5],
  [/belanja|fashion|pakaian|baju|skincare|kosmetik/i, 5],
  [/kegiatan|organisasi|acara/i, 5],
  [/sosial|donasi|sedekah|hadiah|kado/i, 4],
];

export function fairWeight(name: string, need: boolean): number {
  for (const [re, w] of FAIR_WEIGHTS) if (re.test(name)) return w;
  return need ? 6 : 4;
}

/**
 * Batas wajar setiap kategori dalam satu siklus, dihitung otomatis dari seluruh uang bulanan yang boleh dipakai:
 *  1. Kategori yang terhubung ke dompet ber-alokasi: alokasi dompet dibagi rata ke kategori-kategorinya
 *     (pilihan pengguna sendiri, jadi paling dihormati).
 *  2. Kategori lain: sisa uang (pool − alokasi dompet di atas) dibagi menurut bobot kebiasaan belanja.
 *     Bila sisa itu habis, bobot dipakai terhadap seluruh pool supaya batasnya tetap masuk akal.
 */
export function fairCategoryLimits(a: {
  categories: readonly { name: string; need: boolean }[];
  pool: number;
  wallets?: readonly { categories: readonly string[]; allocated: number; type?: string; archived?: boolean }[];
}): Record<string, number> {
  const out: Record<string, number> = {};
  const pool = Math.max(0, Math.round(a.pool));
  let linkedTotal = 0;
  for (const w of a.wallets ?? []) {
    if (w.archived || w.type === "savings" || w.type === "grant") continue;
    const cats = w.categories.filter((c) => a.categories.some((x) => x.name === c));
    if (!(w.allocated > 0) || cats.length === 0) continue;
    const per = Math.floor(w.allocated / cats.length);
    for (const c of cats) out[c] = (out[c] ?? 0) + per;
    linkedTotal += per * cats.length;
  }
  const rest = a.categories.filter((c) => out[c.name] === undefined);
  if (rest.length === 0) return out;
  const left = pool - linkedTotal;
  const base = left > 0 ? left : pool;
  const sumW = rest.reduce((s, c) => s + fairWeight(c.name, c.need), 0);
  for (const c of rest) out[c.name] = sumW > 0 ? Math.round((base * fairWeight(c.name, c.need)) / sumW) : 0;
  return out;
}

export type FairStatus = "none" | "ok" | "near" | "over";
export function fairStatus(spent: number, fair: number | undefined): FairStatus {
  if (!fair || fair <= 0) return "none";
  const r = spent / fair;
  return r > 1 ? "over" : r >= 0.8 ? "near" : "ok";
}

export interface CategoryItemLine {
  name: string;
  qty: number;
  total: number;
  /** Jumlah struk yang memuat barang ini. */
  receipts: number;
}

type TxWithItems = FinTx & { items?: { item_name: string; quantity: number; unit_price: number }[] };

/**
 * Rincian barang satu kategori dalam satu periode: barang dengan nama sama digabung (tanpa beda huruf besar/kecil).
 * Struk tanpa rincian barang memakai judulnya sebagai satu baris.
 */
export function categoryItems(txs: readonly TxWithItems[], a: { userId: string; start: string; end: string; category: string }): CategoryItemLine[] {
  const map = new Map<string, CategoryItemLine>();
  const add = (name: string, qty: number, total: number) => {
    const label = name.trim() || "Tanpa nama";
    const k = label.toLowerCase();
    const cur = map.get(k) ?? { name: label, qty: 0, total: 0, receipts: 0 };
    cur.qty += qty;
    cur.total += total;
    cur.receipts += 1;
    map.set(k, cur);
  };
  for (const t of txs) {
    if (t.user_id !== a.userId || t.type !== "expense" || (t.category || "Lainnya") !== a.category) continue;
    if (!isCounted(t)) continue;
    if (t.transaction_date < a.start || t.transaction_date > a.end) continue;
    const items = (t.items ?? []).filter((i) => i && Number(i.unit_price) > 0);
    if (items.length === 0) add(t.title, 1, Number(t.total_amount) || 0);
    else for (const i of items) add(i.item_name, Math.max(1, Number(i.quantity) || 1), Math.max(1, Number(i.quantity) || 1) * Number(i.unit_price));
  }
  return [...map.values()].sort((x, y) => y.total - x.total || x.name.localeCompare(y.name));
}

/* ───────────── Aktivitas dompet & celengan (V6.0, Supervisor) ───────────── */

export interface Activity {
  count: number;
  total: number;
  /** Tanggal catatan terakhir (`YYYY-MM-DD`), kosong bila belum ada. */
  last: string;
}

/**
 * Jumlah catatan per dompet (`walletId`) dan per celengan (`goalId`) dalam satu periode, dipakai mengurutkan
 * daftar di halaman Pemantauan: yang paling sering dipakai naik ke atas.
 */
export function activityOf(txs: readonly (FinTx & { goalId?: string })[], a: { userId: string; start: string; end: string }): { wallets: Record<string, Activity>; goals: Record<string, Activity> } {
  const wallets: Record<string, Activity> = {};
  const goals: Record<string, Activity> = {};
  const bump = (m: Record<string, Activity>, k: string, amt: number, d: string) => {
    const cur = m[k] ?? { count: 0, total: 0, last: "" };
    cur.count += 1;
    cur.total += amt;
    if (d > cur.last) cur.last = d;
    m[k] = cur;
  };
  for (const t of txs) {
    if (t.user_id !== a.userId || !isCounted(t)) continue;
    if (t.transaction_date < a.start || t.transaction_date > a.end) continue;
    const amt = Number(t.total_amount) || 0;
    if (t.walletId) bump(wallets, t.walletId, amt, t.transaction_date);
    if (t.type === "saving" && t.goalId) bump(goals, t.goalId, amt, t.transaction_date);
  }
  return { wallets, goals };
}

/** Urutan "paling aktif dulu": jumlah catatan, lalu tanggal terakhir, lalu urutan asal. */
export function byActivity<T extends { id: string }>(list: readonly T[], act: Record<string, Activity>): T[] {
  return list
    .map((x, i) => ({ x, i, a: act[x.id] }))
    .sort((p, q) => (q.a?.count ?? 0) - (p.a?.count ?? 0) || (q.a?.last ?? "").localeCompare(p.a?.last ?? "") || p.i - q.i)
    .map((p) => p.x);
}

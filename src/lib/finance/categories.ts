/**
 * Kategori kas milik pengguna (V5.8). Murni: tanpa React / store.
 *
 * - Sistem menyediakan kategori bawaan (`EXPENSE_CATEGORIES` & `INCOME_CATEGORIES`). Pengguna boleh menambah
 *   kategori sendiri dan menyembunyikan kategori bawaan yang tidak dipakai. Semua disimpan sebagai SATU dokumen
 *   `category_sets` per pengguna (`cs-<userId>`).
 * - Setiap kategori terhubung ke paling banyak SATU dompet (pengeluaran lewat `SubWallet.categories`, pemasukan lewat
 *   `SubWallet.incomeCategories`). Aturan "tidak boleh sama" melatih disiplin: satu pos belanja = satu jatah.
 */
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from "../spending-detective";
import type { SubWallet } from "./types";

export type CategoryKind = "expense" | "income";
export type CategoryGroup = "need" | "want" | "income";

export interface CustomCategory {
  name: string;
  kind: CategoryKind;
  /** Hanya pengeluaran: kebutuhan atau keinginan. */
  group?: "need" | "want";
  color: string;
  createdAt: string;
}

export interface CategorySet {
  /** `cs-<userId>` — satu dokumen per pengguna. */
  id: string;
  userId: string;
  custom: CustomCategory[];
  /** Nama kategori BAWAAN yang disembunyikan pengguna. */
  hidden: string[];
  /** V5.9: ikon pilihan per nama kategori (bawaan maupun buatan), kunci `c:<cozy>` atau `g:<glyph>`. */
  icons?: Record<string, string>;
  updatedAt: string;
}

export interface CategoryOption {
  name: string;
  kind: CategoryKind;
  group: CategoryGroup;
  color: string;
  custom: boolean;
  /** Ikon pilihan pengguna (bila ada). */
  icon?: string;
}

/** Kunci ikon kategori: `c:<nama ikon cozy>` atau `g:<nama glyph>`, huruf kecil/angka/garis bawah. */
export const isValidIconKey = (key: unknown): key is string => typeof key === "string" && /^[cg]:[a-z0-9_]{1,30}$/.test(key);
export const MAX_CATEGORY_ICONS = 60;

export const MAX_CUSTOM_CATEGORIES = 20;
export const MAX_CATEGORY_NAME = 24;
export const categorySetIdFor = (userId: string) => `cs-${userId}`;

const PALETTE = ["#58CC02", "#38B6FF", "#CE82FF", "#FFC800", "#FF8B7B", "#E5A400", "#FF4B4B", "#A552DB", "#1CB0A0", "#FF9600"];
export const pickCategoryColor = (seed: number) => PALETTE[Math.abs(seed) % PALETTE.length];

const DEFAULT_EXPENSE: CategoryOption[] = EXPENSE_CATEGORIES.map((c) => ({ name: c.name, kind: "expense", group: c.group, color: c.color, custom: false }));
const DEFAULT_INCOME: CategoryOption[] = INCOME_CATEGORIES.map((c, i) => ({ name: c.name, kind: "income", group: "income", color: ["#58CC02", "#1CB0A0", "#FFC800", "#38B6FF"][i % 4], custom: false }));

export const isDefaultCategory = (name: string, kind?: CategoryKind): boolean =>
  (kind !== "income" && DEFAULT_EXPENSE.some((c) => c.name === name)) || (kind !== "expense" && DEFAULT_INCOME.some((c) => c.name === name));

/** Kategori yang dipakai pengguna untuk satu jenis (bawaan yang tidak disembunyikan + buatan sendiri). */
export function categoriesFor(set: Pick<CategorySet, "custom" | "hidden" | "icons"> | undefined, kind: CategoryKind): CategoryOption[] {
  const base = kind === "expense" ? DEFAULT_EXPENSE : DEFAULT_INCOME;
  const hidden = new Set(set?.hidden ?? []);
  const custom: CategoryOption[] = (set?.custom ?? [])
    .filter((c) => c.kind === kind)
    .map((c) => ({ name: c.name, kind, group: kind === "income" ? "income" : c.group ?? "want", color: c.color, custom: true }));
  return withIcons([...base.filter((c) => !hidden.has(c.name)), ...custom], set);
}

/** Tempelkan ikon pilihan pengguna ke daftar kategori. */
function withIcons(list: CategoryOption[], set: Pick<CategorySet, "icons"> | undefined): CategoryOption[] {
  const icons = set?.icons ?? {};
  return list.map((c) => (isValidIconKey(icons[c.name]) ? { ...c, icon: icons[c.name] } : c));
}

/** Kategori bawaan yang sedang disembunyikan (bisa dipulihkan). */
export function hiddenDefaults(set: Pick<CategorySet, "hidden"> | undefined, kind: CategoryKind): CategoryOption[] {
  const hidden = new Set(set?.hidden ?? []);
  return (kind === "expense" ? DEFAULT_EXPENSE : DEFAULT_INCOME).filter((c) => hidden.has(c.name));
}

/** Info satu kategori, termasuk kategori lama yang sudah dihapus (tetap bisa ditampilkan di riwayat). */
export function categoryInfo(set: Pick<CategorySet, "custom" | "hidden" | "icons"> | undefined, name: string): CategoryOption {
  const all = [...DEFAULT_EXPENSE, ...DEFAULT_INCOME, ...(set?.custom ?? []).map((c) => ({ name: c.name, kind: c.kind, group: (c.kind === "income" ? "income" : c.group ?? "want") as CategoryGroup, color: c.color, custom: true }))];
  const found = all.find((c) => c.name === name) ?? { name, kind: "expense" as const, group: "want" as const, color: "#7A6E65", custom: true };
  return withIcons([found], set)[0];
}

const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");

/** Nama kategori baru: wajib diisi, maksimal 24 huruf, tidak boleh kembar dengan kategori mana pun (bawaan atau buatan). */
export function validateCategoryName(name: string, set: Pick<CategorySet, "custom" | "hidden"> | undefined): string | null {
  const n = name.trim();
  if (!n) return "Nama kategori belum diisi.";
  if (n.length > MAX_CATEGORY_NAME) return `Nama kategori maksimal ${MAX_CATEGORY_NAME} huruf.`;
  if (!/[\p{L}\p{N}]/u.test(n)) return "Nama kategori harus berisi huruf atau angka.";
  const taken = [...DEFAULT_EXPENSE, ...DEFAULT_INCOME].map((c) => c.name).concat((set?.custom ?? []).map((c) => c.name));
  const dup = taken.find((t) => norm(t) === norm(n));
  if (dup) return (set?.hidden ?? []).includes(dup) ? `"${dup}" adalah kategori bawaan yang kamu sembunyikan. Pulihkan saja.` : `Kategori "${dup}" sudah ada.`;
  if ((set?.custom ?? []).length >= MAX_CUSTOM_CATEGORIES) return `Kategori buatan sendiri maksimal ${MAX_CUSTOM_CATEGORIES}.`;
  return null;
}

/* ───────────── Rekomendasi saat mengetik ───────────── */

/** Kata kunci → kategori bawaan. Dipakai untuk mencari kategori DAN menebak kategori dari nama barang. */
const KEYWORDS: Record<string, string[]> = {
  "Makan Pokok": ["makan", "nasi", "ayam", "mie", "bakso", "soto", "warteg", "sarapan", "lauk", "sayur", "ikan", "telur", "padang", "geprek", "pecel", "gado", "rendang", "sate"],
  Transportasi: ["ojek", "grab", "gojek", "maxim", "bensin", "bus", "krl", "kereta", "angkot", "parkir", "tol", "transjakarta", "mrt", "taksi", "travel", "tiket bus"],
  "Kuliah/Alat Tulis": ["buku", "pulpen", "pensil", "fotokopi", "print", "kuliah", "sekolah", "kertas", "jilid", "modul", "spp", "ukt", "tugas", "penggaris"],
  Tagihan: ["listrik", "token", "pulsa", "kuota", "wifi", "internet", "kos", "kost", "air", "pdam", "cicilan", "langganan", "bpjs", "netflix", "spotify"],
  "Jajan/Cemilan": ["jajan", "snack", "cemilan", "ciki", "roti", "permen", "coklat", "martabak", "gorengan", "seblak", "cilok", "es krim", "kue"],
  "Kopi/Minuman": ["kopi", "teh", "boba", "minum", "jus", "susu", "es teh", "latte", "thai tea", "air mineral", "aqua", "cappuccino"],
  Nongkrong: ["nongkrong", "cafe", "kafe", "hangout", "karaoke", "main bareng", "traktir"],
  "Belanja/Hiburan": ["baju", "sepatu", "nonton", "bioskop", "game", "shopee", "tokopedia", "skincare", "hiburan", "topup", "top up", "konser", "mainan", "aksesoris"],
  Lainnya: ["lain", "donasi", "sedekah", "kado", "hadiah"],
  "Uang Saku Bulanan": ["uang saku", "jajan bulanan", "kiriman", "transfer ortu", "bulanan"],
  "Bonus Orang Tua / Abang": ["bonus", "abang", "kakak", "om", "tante", "angpao", "thr"],
  "Hadiah Tukar Poin Gamifikasi": ["poin", "hadiah poin", "tukar poin"],
  "Tabungan / Lainnya": ["tabungan", "freelance", "jualan", "gaji", "upah", "beasiswa"],
};

/** Urutkan kategori menurut kecocokan dengan teks yang diketik: awal nama > kata dalam nama > isi nama > kata kunci. */
export function searchCategories(options: readonly CategoryOption[], query: string): CategoryOption[] {
  const q = norm(query);
  if (!q) return [...options];
  const scored: { c: CategoryOption; s: number }[] = [];
  for (const c of options) {
    const n = norm(c.name);
    let s = 0;
    if (n === q) s = 100;
    else if (n.startsWith(q)) s = 80;
    else if (n.split(/[\s/]+/).some((w) => w.startsWith(q))) s = 60;
    else if (n.includes(q)) s = 40;
    else if ((KEYWORDS[c.name] ?? []).some((k) => k.startsWith(q) || q.includes(k))) s = 25;
    if (s > 0) scored.push({ c, s });
  }
  return scored.sort((a, b) => b.s - a.s).map((x) => x.c);
}

/** Tebak kategori dari nama barang ("Grab ke kampus" → Transportasi). `undefined` bila tidak yakin. */
export function suggestCategoryForItem(itemName: string, options: readonly CategoryOption[]): string | undefined {
  const t = ` ${norm(itemName)} `;
  if (t.trim().length < 3) return undefined;
  let best: { name: string; len: number } | undefined;
  for (const c of options) {
    // kategori buatan sendiri: cocok bila namanya muncul di nama barang
    const words = [...(KEYWORDS[c.name] ?? []), ...(c.custom ? [norm(c.name)] : [])];
    for (const k of words) {
      if (t.includes(` ${k}`) && (!best || k.length > best.len)) best = { name: c.name, len: k.length };
    }
  }
  return best?.name;
}

/* ───────────── Hubungan kategori ↔ dompet ───────────── */

const liveSpendWallets = (wallets: readonly SubWallet[], userId: string) =>
  wallets.filter((w) => w.userId === userId && !w.archived && w.type !== "savings" && w.type !== "grant");

/** Dompet yang terhubung ke kategori ini (ketat: tanpa tebakan). */
export function walletOfCategory(wallets: readonly SubWallet[], userId: string, category: string, kind: CategoryKind): SubWallet | undefined {
  return liveSpendWallets(wallets, userId).find((w) => (kind === "expense" ? w.categories : w.incomeCategories ?? []).includes(category));
}

/** Pemilik setiap kategori (nama kategori → nama dompet) untuk satu jenis. */
export function categoryOwners(wallets: readonly SubWallet[], userId: string, kind: CategoryKind): Map<string, SubWallet> {
  const m = new Map<string, SubWallet>();
  for (const w of liveSpendWallets(wallets, userId)) for (const c of kind === "expense" ? w.categories : w.incomeCategories ?? []) m.set(c, w);
  return m;
}

/** Validasi kategori sebuah dompet: harus dikenal dan tidak dipakai dompet lain milik pengguna yang sama. */
export function validateWalletCategories(a: {
  wallets: readonly SubWallet[];
  userId: string;
  walletId: string;
  expense: readonly string[];
  income: readonly string[];
  set: Pick<CategorySet, "custom" | "hidden"> | undefined;
}): string | null {
  const w = a.wallets.find((x) => x.id === a.walletId && x.userId === a.userId);
  if (!w || w.archived) return "Dompet tidak ditemukan.";
  if (w.type === "savings" || w.type === "grant") return "Dompet ini tidak bisa dihubungkan ke kategori.";
  const known = {
    expense: new Set(categoriesFor(a.set, "expense").map((c) => c.name)),
    income: new Set(categoriesFor(a.set, "income").map((c) => c.name)),
  };
  for (const kind of ["expense", "income"] as const) {
    const list = kind === "expense" ? a.expense : a.income;
    if (new Set(list).size !== list.length) return "Ada kategori yang tercantum dua kali.";
    const owners = categoryOwners(a.wallets, a.userId, kind);
    for (const c of list) {
      if (!known[kind].has(c)) return `Kategori "${c}" tidak dikenal.`;
      const o = owners.get(c);
      if (o && o.id !== w.id) return `Kategori "${c}" sudah dipakai ${o.name}. Satu kategori hanya boleh masuk satu dompet.`;
    }
  }
  return null;
}

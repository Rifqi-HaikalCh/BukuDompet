/**
 * Warna identitas anggota keluarga (V5.7). Tiap orang mendapat satu warna tetap supaya gelembung chat
 * (dan penanda lain) bisa dikenali sekilas. Warna ditentukan dari urutan ID di daftar akun, bukan dari acak,
 * jadi tidak berganti antar perangkat dan tidak bentrok selama anggota <= jumlah palet.
 *
 * `name` dipilih gelap supaya kontras terhadap `bg` >= 4,5:1 (teks nama selalu terbaca).
 */
export interface IdentityColor {
  id: string;
  label: string;
  bg: string;
  border: string;
  /** Warna teks nama (gelap). */
  name: string;
  /** Warna titik/aksen kecil. */
  dot: string;
}

export const IDENTITY_PALETTE: readonly IdentityColor[] = [
  { id: "sky", label: "Langit", bg: "#E8F5FF", border: "#9AD2FF", name: "#12527F", dot: "#38B6FF" },
  { id: "peach", label: "Persik", bg: "#FFF0ED", border: "#FFB3A8", name: "#8F2A1B", dot: "#FF8B7B" },
  { id: "matcha", label: "Matcha", bg: "#EDF9E1", border: "#B7E58C", name: "#2B5E00", dot: "#58CC02" },
  { id: "taro", label: "Talas", bg: "#F5EBFF", border: "#D9B3FF", name: "#5E2A8C", dot: "#CE82FF" },
  { id: "honey", label: "Madu", bg: "#FFF7D6", border: "#F5D56B", name: "#6B4A00", dot: "#FFC800" },
  { id: "mint", label: "Mint", bg: "#E0F7F3", border: "#8FDCCB", name: "#0F5C4D", dot: "#2EC4A6" },
  { id: "rose", label: "Mawar", bg: "#FFE9F2", border: "#F7A8C8", name: "#8A1C4F", dot: "#F0589A" },
  { id: "indigo", label: "Nila", bg: "#EAEEFF", border: "#AAB8F5", name: "#26357F", dot: "#6B7FE8" },
  { id: "orange", label: "Jeruk", bg: "#FFEEDB", border: "#FFC58A", name: "#7A3E00", dot: "#FF9600" },
  { id: "lime", label: "Limau", bg: "#F3FADB", border: "#CFE57A", name: "#445A00", dot: "#9BC400" },
  { id: "cyan", label: "Laut", bg: "#DDF6FF", border: "#7FD6F0", name: "#0B546B", dot: "#12B5DD" },
  { id: "lilac", label: "Lilac", bg: "#F9E8FA", border: "#E4A6E8", name: "#6E1F73", dot: "#C957D1" },
];

/** Warna untuk `profileId` di antara `allIds` (urutan ID terurut, jadi sama di semua perangkat). */
export function identityColorFor(profileId: string, allIds: readonly string[]): IdentityColor {
  const sorted = [...new Set(allIds)].sort();
  const idx = sorted.indexOf(profileId);
  if (idx >= 0) return IDENTITY_PALETTE[idx % IDENTITY_PALETTE.length];
  // ID tak dikenal: hash sederhana agar tetap stabil.
  let h = 0;
  for (let i = 0; i < profileId.length; i++) h = (h * 31 + profileId.charCodeAt(i)) >>> 0;
  return IDENTITY_PALETTE[h % IDENTITY_PALETTE.length];
}

/** Rasio kontras WCAG antara dua warna hex #RRGGBB. Dipakai tes agar palet tetap terbaca. */
export function contrastRatio(a: string, b: string): number {
  const lum = (hex: string) => {
    const n = parseInt(hex.slice(1), 16);
    const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
      const c = v / 255;
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

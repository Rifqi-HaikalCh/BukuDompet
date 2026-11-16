/**
 * Tampilan dompet & celengan (V5.7): pilihan karakter dan warna latar. Berkas murni (tanpa React).
 * V6: keluarga "Mochi" (Dompi, Kiko, Pundi; Pipo, Rubi, Miko, Uci, Kero, Cici) jadi bawaan. Dompet lama
 * (kaca, kucing, beruang, kelinci, katak, robot) dihapus: pilihan lama yang tersimpan jatuh ke Dompi.
 * V6.1: celengan klasik (babi, kucing, beruang, katak, dino, kelinci lama) ikut dihapus: pilihan lama jatuh ke Pipo.
 * Pilihan disimpan di dokumen dompet/celengan sendiri (`skin`), jadi ikut tersinkron antar perangkat
 * tanpa perubahan skema database.
 */

export interface Skin {
  character: string;
  bg: string;
}

export interface CharacterDef {
  id: string;
  label: string;
  /** Warna badan [badan, tutup/aksen] untuk dompet; badan celengan memakai `body`. */
  body: string;
  accent: string;
  /** "mochi" = keluarga maskot (V6, lihat `MochiCharacters.tsx`). */
  family?: "mochi";
  /** Jenis karakter, tampil kecil di bawah nama pada pemilih (mis. "Babi mochi"). */
  kind?: string;
}

export const WALLET_CHARACTERS: readonly CharacterDef[] = [
  { id: "dompi", label: "Dompi", kind: "Kulit terakota", body: "#C86D51", accent: "#D9795C", family: "mochi" },
  { id: "dompi-zaitun", label: "Dompi Zaitun", kind: "Kulit hijau", body: "#529463", accent: "#63A574", family: "mochi" },
  { id: "dompi-madu", label: "Dompi Madu", kind: "Kulit emas", body: "#D99B26", accent: "#E8AB34", family: "mochi" },
  { id: "dompi-kopi", label: "Dompi Kopi", kind: "Kulit cokelat", body: "#8A5A44", accent: "#98654D", family: "mochi" },
  { id: "kiko", label: "Kiko", kind: "Dompet koin", body: "#E57A84", accent: "#F4B942", family: "mochi" },
  { id: "pundi", label: "Pundi", kind: "Kantong serut", body: "#F3ECE1", accent: "#C86D51", family: "mochi" },
];

export const PIGGY_CHARACTERS: readonly CharacterDef[] = [
  { id: "pipo", label: "Pipo", kind: "Babi mochi", body: "#F4ACB7", accent: "#E58C9B", family: "mochi" },
  { id: "rubi", label: "Rubi", kind: "Rubah", body: "#E07A5F", accent: "#C86D51", family: "mochi" },
  { id: "miko", label: "Miko", kind: "Kucing belang", body: "#FBF7F0", accent: "#F4A261", family: "mochi" },
  { id: "uci", label: "Uci", kind: "Kelinci", body: "#FFE5EC", accent: "#F4ACB7", family: "mochi" },
  { id: "kero", label: "Kero", kind: "Katak", body: "#74B484", accent: "#529463", family: "mochi" },
  { id: "cici", label: "Cici", kind: "Anak ayam", body: "#F4B942", accent: "#D99B26", family: "mochi" },
];

export interface BgDef {
  id: string;
  label: string;
  /** Nilai CSS `background`. */
  css: string;
  /** Teks di atas latar (kontras terhadap latar). */
  ink: string;
}

export const SKIN_BACKGROUNDS: readonly BgDef[] = [
  { id: "krim", label: "Krim", css: "radial-gradient(circle at 50% 110%,#FFE9B8 0,transparent 60%),#FFF8E8", ink: "#3D352E" },
  { id: "langit", label: "Langit", css: "radial-gradient(circle at 20% 20%,#fff 0,transparent 35%),linear-gradient(180deg,#CBEBFF 0%,#E8F6FF 100%)", ink: "#12324D" },
  { id: "mint", label: "Mint", css: "radial-gradient(circle at 80% 20%,#fff 0,transparent 35%),linear-gradient(180deg,#C5F2E2 0%,#E6FAF2 100%)", ink: "#0F5C4D" },
  { id: "sakura", label: "Sakura", css: "radial-gradient(circle at 18% 28%,#fff 0,transparent 30%),radial-gradient(circle at 84% 70%,#FFD0E2 0,transparent 40%),linear-gradient(180deg,#FFE3EE 0%,#FFF1F6 100%)", ink: "#8A1C4F" },
  { id: "senja", label: "Senja", css: "linear-gradient(180deg,#CDB4F5 0%,#F7B7CF 55%,#FFDDB8 100%)", ink: "#5E2A8C" },
  { id: "kebun", label: "Kebun", css: "radial-gradient(ellipse at 50% 120%,#9ED87A 0,#9ED87A 38%,transparent 39%),linear-gradient(180deg,#D8F1FF 0%,#EAF8D8 100%)", ink: "#2B5E00" },
  { id: "pelangi", label: "Pelangi", css: "linear-gradient(135deg,#FFE3E3 0%,#FFF3C4 25%,#DFF7C9 50%,#CFEAFF 75%,#EBD9FF 100%)", ink: "#3D352E" },
  { id: "malam", label: "Malam", css: "radial-gradient(circle at 20% 25%,#fff 0 1.5px,transparent 2.5px),radial-gradient(circle at 78% 18%,#FFE27A 0 1.5px,transparent 2.5px),radial-gradient(circle at 60% 55%,#fff 0 1px,transparent 2px),linear-gradient(180deg,#2B3A67 0%,#4A5599 100%)", ink: "#FFFFFF" },
];

export const DEFAULT_WALLET_SKIN: Skin = { character: "dompi", bg: "krim" };
export const DEFAULT_PIGGY_SKIN: Skin = { character: "pipo", bg: "langit" };

export const bgById = (id: string | undefined): BgDef => SKIN_BACKGROUNDS.find((b) => b.id === id) ?? SKIN_BACKGROUNDS[0];

export function characterById(kind: "wallet" | "piggy", id: string | undefined): CharacterDef {
  const list = kind === "wallet" ? WALLET_CHARACTERS : PIGGY_CHARACTERS;
  return list.find((c) => c.id === id) ?? list[0];
}

/** Rapikan nilai tak dikenal (data lama / versi lain) menjadi pilihan yang valid. */
export function normalizeSkin(kind: "wallet" | "piggy", skin: Partial<Skin> | undefined): Skin {
  const base = kind === "wallet" ? DEFAULT_WALLET_SKIN : DEFAULT_PIGGY_SKIN;
  return {
    character: characterById(kind, skin?.character).id,
    bg: SKIN_BACKGROUNDS.some((b) => b.id === skin?.bg) ? (skin!.bg as string) : base.bg,
  };
}

/**
 * Peta menu BukuDompet V5.7.
 *
 * Setelah masuk, pengguna tiba di PORTAL (/app) yang berisi kartu besar ke lima ruang: Kas, Chat, Postingan, Pet, Misi.
 * Di dalam tiap ruang, menu samping/bawah HANYA memuat halaman ruang itu, jadi tidak ada lagi satu menu panjang
 * yang memuat semua fitur. Berkas ini murni (tanpa React) agar mudah diuji.
 */

export type SectionId = "portal" | "kas" | "chat" | "postingan" | "pet" | "misi";

export interface SubItem {
  /** Tujuan tautan (boleh memuat query, mis. `/app/pets?tab=shop`). */
  href: string;
  label: string;
  shortLabel: string;
  /** Nama ikon CozyIcon. */
  icon: "home_path" | "cat_saving" | "detective_radar" | "calendar_streak" | "parent_heart" | "pet_paw" | "wardrobe_costume" | "boutique_shop" | "egg_nest" | "missions_scroll" | "rewards_ticket" | "warning_siren" | "crown_sultan" | "combo_sparkle" | "cat_income" | "check_badge";
  /** Kunci pencocok halaman aktif. */
  key: string;
}

export interface SectionDef {
  id: SectionId;
  /** Nama ruang untuk dewasa / anak SD. */
  title: { adult: string; kid: string };
  blurb: { adult: string; kid: string };
  href: { adult: string; kid: string };
  icon: SubItem["icon"];
  /** Warna kartu portal (kelas Tailwind). */
  tone: string;
  items: { adult: SubItem[]; kid: SubItem[] };
}

const item = (key: string, href: string, label: string, shortLabel: string, icon: SubItem["icon"]): SubItem => ({ key, href, label, shortLabel, icon });

export const SECTIONS: Record<Exclude<SectionId, "portal">, SectionDef> = {
  kas: {
    id: "kas",
    title: { adult: "Kas", kid: "Cerita" },
    blurb: { adult: "Catat uang masuk-keluar, dompet, celengan, dan peta perjalananmu.", kid: "Tulis cerita, main games, isi celengan, dan lihat peta petualanganmu." },
    href: { adult: "/app/kas", kid: "/app/journey" },
    icon: "home_path",
    tone: "bg-[#EFFBE6] border-[#C3EFA4] border-b-[#9ED87A]",
    items: {
      adult: [
        item("kas-jurnal", "/app/kas", "Jurnal Kas", "Jurnal", "detective_radar"),
        item("kas-dompet", "/app/kas/dompet", "Dompet & Celengan", "Dompet", "cat_saving"),
        item("kas-peta", "/app/kas/peta", "Peta Jalur", "Peta", "home_path"),
      ],
      kid: [
        item("kid-cerita", "/app/journey", "Cerita Kamu", "Cerita", "missions_scroll"),
        item("kid-games", "/app/journey?tab=games", "Games Belajar", "Games", "combo_sparkle"),
        item("kid-piggy", "/app/journey?tab=piggy", "Celengan Impianku", "Celengan", "cat_saving"),
        item("kid-peta", "/app/journey?tab=map", "Peta Petualangan", "Peta", "home_path"),
      ],
    },
  },
  chat: {
    id: "chat",
    title: { adult: "Chat", kid: "Chat" },
    blurb: { adult: "Ngobrol dengan keluarga. Pet kamu ikut bicara.", kid: "Ngobrol dengan keluarga. Pet kamu ikut bicara." },
    href: { adult: "/app/chat", kid: "/app/chat" },
    icon: "parent_heart",
    tone: "bg-[#EEF8FF] border-[#BCE3FF] border-b-[#89CAFF]",
    items: {
      adult: [item("chat", "/app/chat", "Chat Keluarga", "Chat", "parent_heart")],
      kid: [item("chat", "/app/chat", "Chat Keluarga", "Chat", "parent_heart")],
    },
  },
  postingan: {
    id: "postingan",
    title: { adult: "Postingan", kid: "Postingan" },
    blurb: { adult: "Kegiatan keluarga, peringkat, dan notifikasi.", kid: "Kegiatan keluarga, peringkat, dan notifikasi." },
    href: { adult: "/app/postingan", kid: "/app/postingan" },
    icon: "combo_sparkle",
    tone: "bg-[#FFFBEB] border-[#FDE08D] border-b-[#F5C84C]",
    items: {
      adult: [
        item("post-feed", "/app/postingan", "Postingan", "Postingan", "parent_heart"),
        item("post-rank", "/app/postingan/peringkat", "Peringkat", "Peringkat", "crown_sultan"),
        item("post-notif", "/app/postingan/notifikasi", "Notifikasi", "Notifikasi", "warning_siren"),
      ],
      kid: [
        item("post-feed", "/app/postingan", "Postingan", "Postingan", "parent_heart"),
        item("post-rank", "/app/postingan/peringkat", "Peringkat", "Peringkat", "crown_sultan"),
        item("post-notif", "/app/postingan/notifikasi", "Notifikasi", "Notifikasi", "warning_siren"),
      ],
    },
  },
  pet: {
    id: "pet",
    title: { adult: "Pet", kid: "Pet" },
    blurb: { adult: "Rawat pet, ganti kostum di lemari, belanja di butik, dan adopsi pet baru.", kid: "Rawat pet, ganti kostum di lemari, belanja di butik, dan adopsi pet baru." },
    href: { adult: "/app/pets", kid: "/app/pets" },
    icon: "pet_paw",
    tone: "bg-[#F8F0FF] border-[#E2C6FF] border-b-[#CE9BF5]",
    items: {
      adult: [
        item("pet-lemari", "/app/pets?tab=wardrobe", "Lemari Kostum", "Lemari", "wardrobe_costume"),
        item("pet-butik", "/app/pets?tab=shop", "Butik", "Butik", "boutique_shop"),
        item("pet-adopsi", "/app/pets?tab=kandang", "Adopsi Pet", "Adopsi", "egg_nest"),
      ],
      kid: [
        item("pet-lemari", "/app/pets?tab=wardrobe", "Lemari Kostum", "Lemari", "wardrobe_costume"),
        item("pet-butik", "/app/pets?tab=shop", "Butik", "Butik", "boutique_shop"),
        item("pet-adopsi", "/app/pets?tab=kandang", "Adopsi Pet", "Adopsi", "egg_nest"),
      ],
    },
  },
  misi: {
    id: "misi",
    title: { adult: "Misi", kid: "Misi" },
    blurb: { adult: "Misi harian-mingguan, medali, dan pencairan poin.", kid: "Misi harian-mingguan, medali, dan hadiah." },
    href: { adult: "/app/quests", kid: "/app/quests" },
    icon: "missions_scroll",
    tone: "bg-[#FFF2F0] border-[#FFCDC6] border-b-[#FFA89C]",
    items: {
      adult: [item("misi", "/app/quests", "Misi, Medali & Hadiah", "Misi", "missions_scroll")],
      kid: [item("misi", "/app/quests", "Misi, Medali & Hadiah", "Misi", "missions_scroll")],
    },
  },
};

export const SECTION_ORDER: Exclude<SectionId, "portal">[] = ["kas", "chat", "postingan", "pet", "misi"];

/** Ruang tempat sebuah alamat berada. Alamat tak dikenal dianggap portal. */
export function sectionOfPath(pathname: string | null | undefined): SectionId {
  const p = (pathname ?? "").split("?")[0].replace(/\/+$/, "") || "/";
  if (p === "/app") return "portal";
  if (p.startsWith("/app/kas") || p.startsWith("/app/journey") || p.startsWith("/app/detective")) return "kas";
  if (p.startsWith("/app/chat")) return "chat";
  if (p.startsWith("/app/postingan")) return "postingan";
  if (p.startsWith("/app/pets") || p.startsWith("/app/shop")) return "pet";
  if (p.startsWith("/app/quests") || p.startsWith("/app/missions") || p.startsWith("/app/rewards")) return "misi";
  return "portal";
}

/**
 * Apakah submenu `it` sedang aktif. Untuk alamat ber-query (`?tab=`) yang dicocokkan adalah nilai tab-nya;
 * halaman pet tanpa `tab` dianggap Lemari.
 */
export function isSubItemActive(it: SubItem, pathname: string | null | undefined, search: string | URLSearchParams | null | undefined): boolean {
  const path = (pathname ?? "").replace(/\/+$/, "") || "/";
  const [hrefPath, hrefQuery] = it.href.split("?");
  const sp = typeof search === "string" ? new URLSearchParams(search) : (search ?? new URLSearchParams());
  if (hrefQuery) {
    const want = new URLSearchParams(hrefQuery).get("tab");
    const got = sp.get("tab");
    if (path !== hrefPath) return false;
    if (it.key === "pet-lemari") return !got || got === "wardrobe";
    if (it.key === "pet-adopsi") return got === "kandang" || got === "adopt";
    return got === want;
  }
  // /app/journey tanpa tab (atau tab tak dikenal) = Cerita Kamu (anak)
  if (it.key === "kid-cerita") return path === "/app/journey" && !["games", "piggy", "map", "detective"].includes(sp.get("tab") ?? "");
  if (it.key === "kas-jurnal") return path === "/app/kas";
  // Cocok persis: /app/postingan tidak ikut aktif saat berada di /app/postingan/peringkat.
  return path === hrefPath;
}

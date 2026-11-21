"use client";

/**
 * Katalog ikon kategori (V5.9) + pemilihnya. Ikon disimpan sebagai kunci pendek:
 *   `c:<nama>` = ikon bergambar besar (CozyIcon), `g:<nama>` = ikon garis (GlyphIcon).
 * Dikelompokkan agar mudah dicari, dengan kolom cari kata ("kopi", "bus", ...).
 */
import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { CozyIcon, ICON_NAMES, type IconName } from "@/components/illustrations/CozyIcons";
import { GLYPH_NAMES, GlyphIcon, type GlyphName } from "@/components/illustrations/GlyphIcons";
import { soundEffects } from "@/lib/sound-effects";
import { cn } from "@/lib/utils";

type IconChoice = { key: string; label: string; words: string };

const c = (name: IconName, label: string, words = ""): IconChoice => ({ key: `c:${name}`, label, words });
const g = (name: GlyphName, label: string, words = ""): IconChoice => ({ key: `g:${name}`, label, words });

export const CATEGORY_ICON_GROUPS: { title: string; items: IconChoice[] }[] = [
  {
    title: "Makan & Minum",
    items: [
      c("cat_food", "Makan", "nasi makan pokok"),
      c("cat_snack", "Jajan", "cemilan snack"),
      g("bento", "Bekal", "bento kotak makan"),
      g("boba", "Minuman", "boba kopi teh es minum"),
      g("leaf", "Sayur", "sayur sehat buah"),
      g("flame", "Pedas", "seblak pedas api masak"),
    ],
  },
  {
    title: "Transportasi",
    items: [
      c("cat_transport", "Kendaraan", "bus ojek motor transport"),
      g("bike", "Sepeda", "sepeda olahraga gowes"),
      g("map", "Perjalanan", "peta jalan travel"),
      g("pin", "Lokasi", "tempat lokasi parkir"),
      g("wind", "Bensin", "bensin angin bbm"),
    ],
  },
  {
    title: "Belajar & Kerja",
    items: [
      c("cat_study", "Belajar", "kuliah sekolah alat tulis"),
      g("books", "Buku", "buku bacaan perpustakaan"),
      g("book_open", "Modul", "modul catatan tugas"),
      g("pen", "Alat tulis", "pulpen pensil fotokopi"),
      g("backpack", "Tas", "tas sekolah kampus"),
      g("bulb", "Kursus", "ide kursus les"),
      g("receipt", "Fotokopi", "print fotokopi struk"),
    ],
  },
  {
    title: "Belanja & Hiburan",
    items: [
      c("cat_shopping", "Belanja", "belanja toko"),
      c("cat_entertainment", "Hiburan", "nonton bioskop"),
      g("shop_bag", "Tas belanja", "belanja online shopee"),
      g("gamepad", "Game", "game topup main"),
      g("music", "Musik", "musik konser spotify"),
      g("headphones", "Gadget", "gadget headset hp"),
      g("shirt", "Baju", "baju kaos pakaian"),
      g("dress", "Fashion", "gaun fashion"),
      g("glasses", "Aksesoris", "kacamata aksesoris"),
      g("teddy", "Mainan", "mainan boneka hobi"),
      g("dice", "Permainan", "permainan board game"),
      g("party", "Pesta", "pesta ulang tahun traktir"),
    ],
  },
  {
    title: "Rumah & Tagihan",
    items: [
      c("cat_bills", "Tagihan", "tagihan listrik air"),
      g("house", "Kos/Rumah", "kos rumah sewa"),
      g("bolt", "Listrik", "listrik token pln"),
      g("chat", "Pulsa", "pulsa kuota internet"),
      g("calendar", "Langganan", "langganan bulanan cicilan"),
      g("lock", "Komitmen", "cicilan komitmen kunci"),
      g("hanger", "Laundry", "laundry cuci baju"),
    ],
  },
  {
    title: "Kesehatan & Diri",
    items: [
      g("heart", "Kesehatan", "obat dokter sehat"),
      g("lifebuoy", "Darurat", "darurat bantuan"),
      g("shield", "Asuransi", "asuransi bpjs perlindungan"),
      g("sun", "Olahraga", "olahraga pagi gym"),
      g("smile", "Perawatan", "skincare perawatan potong rambut"),
      g("paw", "Hewan", "hewan kucing peliharaan"),
      g("sprout", "Tanaman", "tanaman kebun"),
    ],
  },
  {
    title: "Sosial & Hadiah",
    items: [
      g("gift", "Hadiah", "hadiah kado"),
      g("users", "Keluarga", "keluarga teman patungan"),
      g("letter", "Undangan", "undangan acara kegiatan"),
      g("trophy", "Lomba", "lomba kegiatan kampus organisasi"),
      g("crown", "Organisasi", "organisasi himpunan iuran"),
      g("star", "Spesial", "spesial lain"),
    ],
  },
  {
    title: "Uang Masuk & Tabungan",
    items: [
      c("cat_income", "Pemasukan", "uang saku gaji"),
      c("cat_saving", "Tabungan", "nabung tabungan"),
      c("coin_rupiah", "Koin", "koin uang"),
      c("piggy_bank", "Celengan", "celengan impian"),
      c("wallet_cozy", "Dompet", "dompet"),
      g("money_bag", "Kantong uang", "bonus thr angpao"),
      g("coin", "Rupiah", "uang receh"),
      g("tag", "Jualan", "jualan diskon harga"),
      g("mailbox", "Kiriman", "kiriman transfer"),
      c("rewards_ticket", "Hadiah poin", "poin hadiah"),
    ],
  },
  {
    title: "Lainnya",
    items: [
      c("mystery_box", "Lainnya", "lain misteri"),
      g("sparkle", "Kilau", "lain"),
      g("question", "Tak terduga", "tak terduga lain"),
      g("clock", "Waktu", "jam waktu"),
      g("tree", "Liburan", "liburan alam"),
      g("beach", "Pantai", "liburan pantai wisata"),
    ],
  },
];

const VALID = new Set<string>([...ICON_NAMES.map((n) => `c:${n}`), ...GLYPH_NAMES.map((n) => `g:${n}`)]);
export const ALL_CATEGORY_ICONS: IconChoice[] = CATEGORY_ICON_GROUPS.flatMap((gr) => gr.items).filter((i) => VALID.has(i.key));

/** Gambar ikon dari kuncinya. `undefined` bila kunci tidak dikenal. */
export function ChosenIcon({ icon, size = 18, className }: { icon: string; size?: number; className?: string }) {
  if (!VALID.has(icon)) return null;
  const [kind, name] = [icon.slice(0, 1), icon.slice(2)];
  if (kind === "c") return <CozyIcon name={name as IconName} size={size} className={className} />;
  return <GlyphIcon name={name as GlyphName} size={size} className={className} />;
}
export const isKnownIcon = (icon: string | undefined): icon is string => Boolean(icon && VALID.has(icon));

export function CategoryIconPicker({ value, onChange, color = "#58CC02" }: { value?: string; onChange: (icon: string | null) => void; color?: string }) {
  const [q, setQ] = useState("");
  const groups = useMemo(() => {
    const t = q.trim().toLowerCase();
    return CATEGORY_ICON_GROUPS.map((gr) => ({
      ...gr,
      items: gr.items.filter((i) => VALID.has(i.key) && (!t || i.label.toLowerCase().includes(t) || i.words.includes(t))),
    })).filter((gr) => gr.items.length > 0);
  }, [q]);
  return (
    <div className="space-y-2 min-w-0">
      <div className="flex items-center gap-2">
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Cari ikon (cth: kopi, bus, buku)"
          aria-label="Cari ikon kategori"
          className="flex-1 min-w-0 px-3 py-1.5 rounded-xl border-2 border-[#E6DFD2] bg-white text-xs font-bold focus:outline-none focus:border-[#38B6FF]"
        />
        {value && (
          <button type="button" onClick={() => onChange(null)} className="shrink-0 px-2 py-1 rounded-lg text-[11px] font-display font-extrabold text-[#7A6E65] hover:bg-[#F7F3EB] cursor-pointer">
            Pakai bawaan
          </button>
        )}
      </div>
      <div className="max-h-56 overflow-y-auto overscroll-contain space-y-2 pr-1">
        {groups.length === 0 && <p className="text-xs font-bold text-[#7A6E65]">Ikon tidak ditemukan.</p>}
        {groups.map((gr) => (
          <div key={gr.title}>
            <p className="text-[10px] font-display font-extrabold uppercase tracking-wide text-[#7A6E65] mb-1">{gr.title}</p>
            <div role="radiogroup" aria-label={gr.title} className="grid grid-cols-6 sm:grid-cols-8 gap-1.5">
              {gr.items.map((i) => {
                const on = value === i.key;
                return (
                  <motion.button
                    key={i.key}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    aria-label={i.label}
                    title={i.label}
                    whileHover={{ y: -2, scale: 1.06 }}
                    whileTap={{ scale: 0.92 }}
                    onClick={() => {
                      soundEffects.tactileClick();
                      onChange(i.key);
                    }}
                    className={cn("aspect-square rounded-xl border-2 grid place-items-center cursor-pointer", on ? "bg-white border-b-[3px]" : "bg-white border-[#E6DFD2] hover:border-[#BCE3FF]")}
                    style={on ? { borderColor: color } : undefined}
                  >
                    <ChosenIcon icon={i.key} size={22} />
                  </motion.button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

"use client";

/**
 * Portal & menu Pemantauan Supervisor (V6.1). Halaman Pemantauan dipecah jadi menu agar tidak penuh informasi:
 * Portal menampilkan ringkasan anak + kartu menu; setiap menu membuka satu halaman dengan satu topik.
 * Semua menu memakai gaya kartu yang sama (gambar Kak Lumi + alat peraga, judul, ringkasan satu baris, lencana),
 * baik di Portal, di bilah menu atas halaman, maupun di sidebar.
 */
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { MotionConfig, motion } from "framer-motion";
import { SectionProp, type SectionArtId } from "@/components/ui/LumiSection";
import { GlyphInline } from "@/components/illustrations/GlyphIcons";
import { useFinanceStore } from "@/store/useFinanceStore";
import { openedViaOf } from "@/lib/finance/opening";
import { soundEffects } from "@/lib/sound-effects";
import { cn } from "@/lib/utils";

export type SupMenuId = "tindakan" | "pengeluaran" | "anggaran" | "dompet" | "celengan" | "jurnal" | "cerita" | "arcade";

export type SupMenuDef = { id: SupMenuId; label: string; hint: string; art: SectionArtId; tone: string; ring: string };

const MENU: Record<SupMenuId, SupMenuDef> = {
  tindakan: { id: "tindakan", label: "Perlu Tindakan", hint: "Persetujuan & kabar baru", art: "bell", tone: "bg-[#FFFCF0]", ring: "border-[#FDE08D] border-b-[#F5C84C]" },
  pengeluaran: { id: "pengeluaran", label: "Pengeluaran", hint: "Kategori & angka harian", art: "chart", tone: "bg-[#FFF7F5]", ring: "border-[#FFCDC6] border-b-[#F2A99E]" },
  anggaran: { id: "anggaran", label: "Anggaran", hint: "Uang bulanan & uang masuk", art: "target", tone: "bg-[#F6FCF0]", ring: "border-[#C3EFA4] border-b-[#9ED87A]" },
  dompet: { id: "dompet", label: "Dompet", hint: "Saldo tiap dompet", art: "wallet", tone: "bg-[#F4FAFF]", ring: "border-[#BCE3FF] border-b-[#8CCBFF]" },
  celengan: { id: "celengan", label: "Celengan", hint: "Celengan impian", art: "piggy", tone: "bg-[#FFF5F8]", ring: "border-[#FFC2CF] border-b-[#FF8FA3]" },
  jurnal: { id: "jurnal", label: "Jurnal & Kalender", hint: "Rincian per barang", art: "calendar", tone: "bg-[#FAF5FF]", ring: "border-[#E3CCFF] border-b-[#CFA8FF]" },
  cerita: { id: "cerita", label: "Cerita Harian", hint: "Cerita, perasaan & topik obrolan", art: "book", tone: "bg-[#FAF5FF]", ring: "border-[#E3CCFF] border-b-[#CFA8FF]" },
  arcade: { id: "arcade", label: "Games Belajar", hint: "Kemampuan & waktu main", art: "game", tone: "bg-[#F4FAFF]", ring: "border-[#BCE3FF] border-b-[#8CCBFF]" },
};

/** Menu khusus Anak SD: tidak ada uang bulanan, dompet, atau jurnal kas, jadi menunya berbeda dari pengguna kas. */
const KID_MENU: Partial<Record<SupMenuId, Partial<SupMenuDef>>> = {
  celengan: { label: "Celengan Impian", hint: "Tabungan & impian anak" },
};

/**
 * Urutan menu menurut prioritas orang tua.
 *  - Pengguna kas: persetujuan, pengeluaran, anggaran, dompet, celengan, jurnal.
 *  - Anak SD: cerita harian, games belajar, celengan impian. Anak SD tidak mencatat kas,
 *    jadi tidak ada persetujuan uang masuk, anggaran, dompet, maupun jurnal kas.
 */
export function supMenusFor(isKid: boolean): SupMenuDef[] {
  if (isKid) return (["cerita", "arcade", "celengan"] as SupMenuId[]).map((id) => ({ ...MENU[id], ...KID_MENU[id] }));
  return (["tindakan", "pengeluaran", "anggaran", "dompet", "celengan", "jurnal"] as SupMenuId[]).map((id) => MENU[id]);
}

export function isSupMenuId(v: string | null | undefined, isKid: boolean): v is SupMenuId {
  return Boolean(v) && supMenusFor(isKid).some((m) => m.id === v);
}

export function supMenu(id: SupMenuId, isKid = false): SupMenuDef {
  return isKid ? { ...MENU[id], ...KID_MENU[id] } : MENU[id];
}

function MenuArt({ art, on, className }: { art: SectionArtId; on: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} style={{ overflow: "visible" }} aria-hidden="true">
      <SectionProp id={art} on={on} />
    </svg>
  );
}

/** Kartu menu besar di Portal. */
export function SupMenuTile({ menu, summary, summaryTone = "neutral", badge = 0, onOpen }: { menu: SupMenuDef; summary?: string; summaryTone?: "neutral" | "good" | "warn" | "bad"; badge?: number; onOpen: () => void }) {
  const [hot, setHot] = useState(false);
  const tone = { neutral: "text-[#5E544B]", good: "text-[#2E6F00]", warn: "text-[#8A6A00]", bad: "text-[#B0321F]" }[summaryTone];
  return (
    <motion.button
      type="button"
      data-tour={`sup-menu-${menu.id}`}
      onClick={() => {
        soundEffects.tactileClick();
        onOpen();
      }}
      onPointerEnter={() => setHot(true)}
      onPointerLeave={() => setHot(false)}
      onFocus={() => setHot(true)}
      onBlur={() => setHot(false)}
      whileHover={{ y: -3 }}
      className={cn(
        "relative text-left rounded-3xl border-2 border-b-[6px] p-3 sm:p-4 flex flex-col gap-2 min-w-0 cursor-pointer",
        "active:border-b-[2px] active:translate-y-[4px] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-[#38B6FF]",
        menu.tone,
        menu.ring
      )}
    >
      {badge > 0 && (
        <motion.span animate={{ scale: [1, 1.15, 1] }} transition={{ duration: 1.6, repeat: Infinity }} className="absolute -top-2 -right-2 min-w-6 h-6 px-1.5 rounded-full bg-[#FF4B4B] border-2 border-white text-white text-xs font-display font-extrabold grid place-items-center">
          {badge}
        </motion.span>
      )}
      <MenuArt art={menu.art} on={hot || badge > 0} className="w-12 h-12 sm:w-14 sm:h-14" />
      <span className="min-w-0">
        <span className="block font-display text-sm sm:text-base font-extrabold text-[#3D352E] leading-tight">{menu.label}</span>
        <span className={cn("block text-[11px] font-bold leading-snug mt-0.5 line-clamp-2", tone)}>{summary ?? menu.hint}</span>
      </span>
    </motion.button>
  );
}

/** Bilah menu di atas halaman menu: kembali ke Portal + pindah menu tanpa kembali dulu. */
export function SupMenuStrip({ menus, active, badges, onSelect, onPortal }: { menus: SupMenuDef[]; active: SupMenuId; badges?: Partial<Record<SupMenuId, number>>; onSelect: (id: SupMenuId) => void; onPortal: () => void }) {
  useEffect(() => {
    document.getElementById(`sup-strip-${active}`)?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [active]);
  return (
    <nav aria-label="Menu pemantauan" className="flex items-center gap-2 min-w-0">
      <button
        type="button"
        onClick={() => {
          soundEffects.tactileClick();
          onPortal();
        }}
        className="shrink-0 h-11 px-3 rounded-2xl bg-white border-2 border-[#E6DFD2] border-b-[4px] border-b-[#D4C9B4] font-display text-xs font-extrabold text-[#3D352E] flex items-center gap-1 cursor-pointer active:border-b-[2px] active:translate-y-[2px]"
      >
        <GlyphInline name="chevron_left" className="w-4 h-4" /> Portal
      </button>
      <div className="flex-1 min-w-0 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <div className="flex gap-1.5 w-max py-1 pr-1">
          {menus.map((m) => {
            const on = m.id === active;
            const b = badges?.[m.id] ?? 0;
            return (
              <button
                key={m.id}
                id={`sup-strip-${m.id}`}
                type="button"
                aria-current={on ? "page" : undefined}
                onClick={() => {
                  soundEffects.tactileClick();
                  onSelect(m.id);
                }}
                className={cn(
                  "relative h-11 pl-1.5 pr-3 rounded-2xl border-2 border-b-[4px] flex items-center gap-1.5 font-display text-xs font-extrabold whitespace-nowrap cursor-pointer transition-colors",
                  on ? cn(m.tone, m.ring, "text-[#3D352E]") : "bg-white border-[#E6DFD2] border-b-[#D4C9B4] text-[#5E544B] hover:bg-[#FFFDF9]"
                )}
              >
                <MenuArt art={m.art} on={on} className="w-8 h-8" />
                {m.label}
                {b > 0 && <span className="min-w-4 h-4 px-1 rounded-full bg-[#FF4B4B] text-white text-[9px] grid place-items-center">{b}</span>}
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
}

/** Judul halaman menu (satu gaya untuk semua menu). */
export function SupMenuHeading({ menu, childName, aside }: { menu: SupMenuDef; childName: string; aside?: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <div className="flex items-center gap-3 min-w-0">
        <motion.span initial={{ scale: 0.8, rotate: -8 }} animate={{ scale: 1, rotate: 0 }} className={cn("w-14 h-14 rounded-2xl border-2 border-b-[4px] grid place-items-center shrink-0", menu.tone, menu.ring)}>
          <MenuArt art={menu.art} on className="w-11 h-11" />
        </motion.span>
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-xl sm:text-2xl font-extrabold text-[#3D352E] leading-tight">{menu.label}</h1>
          <p className="text-xs font-bold text-[#7A6E65] leading-snug">
            {menu.hint} • {childName}
          </p>
        </div>
        {aside}
      </div>
    </MotionConfig>
  );
}

/* ───────────────────────── Kabar (bukan persetujuan) yang bisa ditandai sudah dibaca ───────────────────────── */

export type OpenedNews = { key: string; at: string; count: number; via: string };

/** Dompet yang baru dibuka anak dalam 7 hari terakhir, dikelompokkan per waktu pembukaan. */
export function useOpenedNews(userId: string): OpenedNews[] {
  const walletsAll = useFinanceStore((s) => s.subWallets);
  return useMemo(() => {
    const cutoff = Date.now() - 7 * 86_400_000;
    const groups = new Map<string, OpenedNews>();
    for (const w of walletsAll) {
      if (w.userId !== userId || w.archived || w.type === "savings" || w.type === "grant" || !w.openedAt || openedViaOf(w) === "legacy") continue;
      if (Date.parse(w.openedAt) < cutoff) continue;
      const g = groups.get(w.openedAt) ?? { key: `${userId}:${w.openedAt}`, at: w.openedAt, via: openedViaOf(w), count: 0 };
      g.count += 1;
      groups.set(w.openedAt, g);
    }
    return [...groups.values()].sort((a, b) => (a.at < b.at ? 1 : -1)).slice(0, 5);
  }, [walletsAll, userId]);
}

const READ_KEY = "bd-sup-news-read";
const READ_EVENT = "bd-sup-news-read";

function readSet(): Set<string> {
  try {
    const raw = window.localStorage.getItem(READ_KEY);
    return new Set(raw ? (JSON.parse(raw) as string[]) : []);
  } catch {
    return new Set();
  }
}

/** Kabar yang sudah dibaca Supervisor disimpan di perangkat ini, lalu disembunyikan dari "Perlu Tindakan". */
export function useNewsRead() {
  const [read, setRead] = useState<Set<string>>(() => new Set());
  useEffect(() => {
    setRead(readSet());
    const sync = () => setRead(readSet());
    window.addEventListener(READ_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(READ_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  const markRead = useCallback((keys: string[]) => {
    const next = readSet();
    keys.forEach((k) => next.add(k));
    try {
      window.localStorage.setItem(READ_KEY, JSON.stringify([...next].slice(-200)));
    } catch {
      /* kenyamanan saja */
    }
    setRead(next);
    window.dispatchEvent(new Event(READ_EVENT));
  }, []);
  return { read, markRead };
}

/** Kabar yang belum dibaca. */
export function useUnreadNews(userId: string) {
  const news = useOpenedNews(userId);
  const { read, markRead } = useNewsRead();
  const unread = news.filter((n) => !read.has(n.key));
  return { unread, markRead };
}

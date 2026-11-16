"use client";

/**
 * Menu per ruang (V5.7): sidebar desktop dan bilah bawah ponsel. Keduanya hanya memuat halaman ruang yang
 * sedang dibuka + satu jalan pulang ke Portal + aksi utama (Catat Kas / Tulis Cerita).
 * Memakai `useSearchParams` (tab Pet/Jurnal), maka WAJIB dibungkus <Suspense> oleh pemakainya.
 */
import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { usePathname, useSearchParams } from "next/navigation";
import { CozyIcon } from "@/components/illustrations/CozyIcons";
import { GlyphInline } from "@/components/illustrations/GlyphIcons";
import { TactileButton, CozyCard } from "@/components/ui/CozyPrimitives";
import { useNotificationCount } from "@/components/family/FamilyNotifications";
import { SECTIONS, isSubItemActive, sectionOfPath, type SubItem } from "@/lib/nav-sections";
import { useQuestState } from "@/lib/use-quest-state";
import { useViewedUser } from "@/lib/use-viewed-user";
import { cn } from "@/lib/utils";

interface NavCtx {
  items: SubItem[];
  sectionTitle: string;
  sectionIcon: SubItem["icon"];
  isKid: boolean;
  badge: (key: string) => number;
  isActive: (it: SubItem) => boolean;
}

function useNavCtx(): NavCtx | null {
  const pathname = usePathname();
  const search = useSearchParams();
  const { profile, isKid } = useViewedUser();
  const quest = useQuestState(profile);
  const notif = useNotificationCount(profile.id);
  const sec = sectionOfPath(pathname);
  if (sec === "portal") return null;
  const def = SECTIONS[sec];
  const who = isKid ? "kid" : "adult";
  const claimable = quest.claimableCount + quest.claimableMedals;
  return {
    items: def.items[who],
    sectionTitle: def.title[who],
    sectionIcon: def.icon,
    isKid,
    badge: (key) => (key === "post-notif" ? notif : key === "misi" ? claimable : 0),
    isActive: (it) => isSubItemActive(it, pathname, search),
  };
}

/** Empat ubin ruang mungil yang berdenyut bergantian: penanda "kembali ke Semua Ruang". */
function RoomsGlyph({ className }: { className?: string }) {
  const tiles = [
    { x: 2, y: 2, fill: "#9ED87A" },
    { x: 15, y: 2, fill: "#89CAFF" },
    { x: 2, y: 15, fill: "#F5C84C" },
    { x: 15, y: 15, fill: "#D9B3FF" },
  ];
  return (
    <svg viewBox="0 0 28 28" className={className} aria-hidden="true">
      {tiles.map((t, i) => (
        <motion.rect
          key={i}
          x={t.x}
          y={t.y}
          width={11}
          height={11}
          rx={3.4}
          fill={t.fill}
          stroke="#3D352E"
          strokeWidth={1.8}
          style={{ transformBox: "fill-box", originX: 0.5, originY: 0.5 }}
          animate={{ scale: [1, 1.16, 1, 1] }}
          transition={{ duration: 2.4, times: [0, 0.12, 0.24, 1], repeat: Infinity, delay: i * 0.3, ease: "easeInOut" }}
        />
      ))}
    </svg>
  );
}

/** Tombol pulang ke Portal: bibir taktil kuning madu, panah yang bergeser saat disorot. */
function BackToPortal({ onNavClick, compact = false }: Pick<NavActions, "onNavClick"> & { compact?: boolean }) {
  return (
    <Link
      href="/app"
      onClick={(e) => onNavClick(e, "/app")}
      aria-label="Kembali ke Semua Ruang"
      className={cn(
        "group flex items-center gap-2.5 rounded-2xl bg-[#FFFBEB] border-2 border-[#FDE08D] border-b-[4px] border-b-[#F5C84C] text-[#3D352E] transition-all",
        "hover:bg-[#FFF4C7] hover:-translate-y-0.5 active:translate-y-[2px] active:border-b-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38B6FF]",
        compact ? "p-1.5 pr-3 shrink-0" : "p-2 pr-3"
      )}
    >
      <span className={cn("shrink-0 rounded-xl bg-white border-2 border-[#FDE08D] flex items-center justify-center transition-transform group-hover:-translate-x-1 group-active:-translate-x-1.5", compact ? "w-8 h-8" : "w-9 h-9")}>
        <GlyphInline name="chevron_left" className="w-4 h-4" />
      </span>
      <span className="min-w-0 leading-tight">
        <span className="block text-[10px] font-display font-extrabold uppercase tracking-wider text-[#8A6A00]">Kembali ke</span>
        <span className={cn("block font-display font-extrabold", compact ? "text-[13px]" : "text-sm")}>Semua Ruang</span>
      </span>
      <RoomsGlyph className={cn("shrink-0 ml-auto transition-transform group-hover:rotate-[-8deg] group-hover:scale-110", compact ? "w-7 h-7" : "w-8 h-8")} />
    </Link>
  );
}

export interface NavActions {
  onNavClick: (e: React.MouseEvent<HTMLAnchorElement>, href: string) => void;
  onPrimary: () => void;
}

/** Sidebar desktop. */
export function SectionSidebar({ onNavClick, onPrimary }: NavActions) {
  const ctx = useNavCtx();
  if (!ctx) return null;
  const { items, sectionTitle, isKid, badge, isActive } = ctx;
  return (
    <aside className="hidden lg:flex flex-col gap-4 sticky top-20 min-w-0 max-w-full">
      <CozyCard tone="white" className="p-3.5 space-y-3">
        <BackToPortal onNavClick={onNavClick} />
        <p className="px-2 text-[11px] font-display font-extrabold uppercase tracking-wider text-[#7A6E65]">Menu {sectionTitle}</p>
        <nav aria-label={`Menu ${sectionTitle}`} className="space-y-1.5">
          {items.map((it) => {
            const active = isActive(it);
            const n = badge(it.key);
            return (
              <Link
                key={it.key}
                href={it.href}
                aria-current={active ? "page" : undefined}
                onClick={(e) => onNavClick(e, it.href)}
                className={cn(
                  "flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl font-display text-sm font-extrabold transition-all min-w-0",
                  active ? "bg-[#38B6FF] text-[#12324D] border-b-[4px] border-b-[#1E88E5]" : "text-[#3D352E] hover:bg-[#F7F3EB]"
                )}
              >
                <span className="flex items-center gap-2.5 leading-snug break-words min-w-0">
                  <CozyIcon name={it.icon} size={22} />
                  <span>{it.label}</span>
                </span>
                {n > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-[#FFC800] text-[#4A3500] font-display tabular-nums text-[11px] font-extrabold shrink-0">{n}</span>
                )}
              </Link>
            );
          })}
        </nav>
        <div className="pt-1">
          <TactileButton variant="matcha" size="md" fullWidth onClick={onPrimary}>
            {!isKid && <CozyIcon name="plus_record" size={22} />}
            {isKid ? "Tulis Cerita" : "Catat Kas"}
          </TactileButton>
        </div>
      </CozyCard>
    </aside>
  );
}

/** Bilah judul ruang untuk ponsel/tablet: tombol kembali ke Portal + nama ruang. */
export function SectionBackBar({ onNavClick }: Pick<NavActions, "onNavClick">) {
  const ctx = useNavCtx();
  if (!ctx) return null;
  return (
    <div className="lg:hidden flex items-center justify-between gap-2 min-w-0">
      <BackToPortal onNavClick={onNavClick} compact />
      <span className="min-w-0 inline-flex items-center gap-1.5 pl-1.5 pr-3 py-1.5 rounded-2xl bg-white border-2 border-[#E6DFD2]">
        <CozyIcon name={ctx.sectionIcon} size={24} />
        <span className="min-w-0 leading-tight">
          <span className="block text-[10px] font-display font-extrabold uppercase tracking-wider text-[#7A6E65]">Ruang</span>
          <span className="block font-display text-[13px] font-extrabold text-[#3D352E] truncate">{ctx.sectionTitle}</span>
        </span>
      </span>
    </div>
  );
}

/** Bilah bawah ponsel: Portal + halaman ruang + tombol aksi di tengah. */
export function SectionBottomNav({ onNavClick, onPrimary }: NavActions) {
  const ctx = useNavCtx();
  if (!ctx) return null;
  const { items, isKid, badge, isActive } = ctx;
  const cells: { key: string; href: string; label: string; icon: SubItem["icon"]; active: boolean; n: number }[] = [
    { key: "portal", href: "/app", label: "Ruang", icon: "home_path", active: false, n: 0 },
    ...items.map((it) => ({ key: it.key, href: it.href, label: it.shortLabel, icon: it.icon, active: isActive(it), n: badge(it.key) })),
  ];
  const left = cells.slice(0, Math.ceil(cells.length / 2));
  const right = cells.slice(Math.ceil(cells.length / 2));
  const cols = cells.length + 1;

  const cell = (c: (typeof cells)[number]) => (
    <Link
      key={c.key}
      href={c.href}
      aria-current={c.active ? "page" : undefined}
      onClick={(e) => onNavClick(e, c.href)}
      className={cn(
        "relative flex flex-col items-center justify-center py-1.5 rounded-2xl text-[10px] font-display font-extrabold transition-all min-w-0",
        c.active ? "bg-[#E3F4FF] text-[#12324D] border border-[#9AD2FF] border-b-[3px] border-b-[#38B6FF]" : "text-[#6B5F56]"
      )}
    >
      <CozyIcon name={c.icon} size={22} />
      <span className="mt-0.5 text-center leading-tight px-0.5 truncate max-w-full">{c.label}</span>
      {c.n > 0 && (
        <span className="absolute -top-1 right-1 min-w-4 h-4 px-1 rounded-full bg-[#FFC800] text-[9px] font-display font-extrabold flex items-center justify-center text-[#4A3500]">{c.n}</span>
      )}
    </Link>
  );

  return (
    <nav aria-label="Menu ruang" className="lg:hidden fixed bottom-3 left-2 right-2 z-40 max-w-lg mx-auto">
      <div
        className="bg-white/95 backdrop-blur-md border-2 border-[#E6DFD2] border-b-[5px] border-b-[#D4C9B4] rounded-3xl px-1.5 py-1.5 grid items-center gap-0.5 shadow-lg"
        style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
      >
        {left.map(cell)}
        <div className="flex justify-center -mt-6">
          <button
            type="button"
            onClick={onPrimary}
            aria-label={isKid ? "Tulis Cerita" : "Catat Kas"}
            className="w-14 h-14 rounded-2xl bg-[#58CC02] hover:bg-[#61DC06] text-[#173300] border-0 border-b-[5px] border-b-[#46A302] active:border-b-[2px] active:translate-y-[3px] flex flex-col items-center justify-center cursor-pointer transition-all shadow-md"
          >
            <CozyIcon name="plus_record" size={24} />
            <span className="text-[8px] font-display font-extrabold leading-none mt-0.5">{isKid ? "Cerita" : "Catat"}</span>
          </button>
        </div>
        {right.map(cell)}
      </div>
    </nav>
  );
}

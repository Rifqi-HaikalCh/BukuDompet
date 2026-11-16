"use client";

/**
 * Menu bergambar Dunia Pet (V6.1). Menggantikan deretan chip teks yang sulit dibaca anak:
 * - `CardScroller`: satu baris kartu yang bisa digeser, dengan tombol panah besar di kiri dan kanan
 *   (tampil di ponsel maupun desktop, hanya bila isinya lebih panjang daripada layar).
 * - `MenuCard`: kartu pilihan dengan ilustrasi yang bergerak; kartu aktif melompat lebih lincah.
 * - `SlotArt` / `StageArt`: ilustrasi untuk kategori item dan fase pertumbuhan.
 */
import React, { useCallback, useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "@/components/illustrations/UiGlyphs";
import { CozyIcon } from "@/components/illustrations/CozyIcons";
import { AccessoryPreviewIcon, type AccessorySlot, type GrowthStage } from "@/components/illustrations/PetAvatarSystem";
import { soundEffects } from "@/lib/sound-effects";
import { cn } from "@/lib/utils";

const FOCUS = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3D352E] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FFFDF9]";
const ACTIVE_SELECTOR = '[aria-pressed="true"],[aria-selected="true"]';

function reducedNow(): boolean {
  return typeof window !== "undefined" && !!window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function CardScroller({ label, watch, children }: { label: string; watch?: unknown; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [edge, setEdge] = useState<{ left: boolean; right: boolean }>({ left: false, right: false });

  const measure = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const left = el.scrollLeft > 4;
    const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 4;
    setEdge((p) => (p.left === left && p.right === right ? p : { left, right }));
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    measure();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    ro?.observe(el);
    el.addEventListener("scroll", measure, { passive: true });
    return () => {
      ro?.disconnect();
      el.removeEventListener("scroll", measure);
    };
  }, [measure, children]);

  useEffect(() => {
    const el = ref.current;
    const active = el?.querySelector<HTMLElement>(ACTIVE_SELECTOR);
    if (!el || !active) return;
    const target = active.offsetLeft - el.offsetLeft - (el.clientWidth - active.offsetWidth) / 2;
    el.scrollTo({ left: Math.max(0, target), behavior: reducedNow() ? "auto" : "smooth" });
  }, [watch]);

  const nudge = (dir: -1 | 1) => {
    const el = ref.current;
    if (!el) return;
    soundEffects.tactileClick();
    el.scrollBy({ left: dir * Math.max(180, el.clientWidth * 0.75), behavior: reducedNow() ? "auto" : "smooth" });
  };

  const overflow = edge.left || edge.right;
  const arrow = (dir: -1 | 1) => {
    const on = dir < 0 ? edge.left : edge.right;
    return (
      <button
        type="button"
        aria-label={`Geser ${label} ke ${dir < 0 ? "kiri" : "kanan"}`}
        disabled={!on}
        onClick={() => nudge(dir)}
        className={cn(
          "shrink-0 self-center w-9 h-14 flex items-center justify-center rounded-2xl border-2 border-b-[4px] text-[#3D352E] transition-opacity",
          on ? "bg-[#FFC800] border-[#E5A400] border-b-[#C98E00] cursor-pointer active:translate-y-[2px] active:border-b-2" : "bg-[#F7F3EB] border-[#E6DFD2] border-b-[#D4C9B4] opacity-40",
          FOCUS
        )}
      >
        {dir < 0 ? <ChevronLeft className="w-5 h-5" aria-hidden="true" /> : <ChevronRight className="w-5 h-5" aria-hidden="true" />}
      </button>
    );
  };

  return (
    <div className="flex items-stretch gap-1.5 min-w-0 max-w-full">
      {overflow && arrow(-1)}
      <div
        ref={ref}
        role="group"
        aria-label={label}
        className="relative flex-1 min-w-0 flex items-stretch gap-2 overflow-x-auto overscroll-x-contain snap-x snap-proximity px-0.5 pt-1 pb-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {children}
      </div>
      {overflow && arrow(1)}
    </div>
  );
}

export function MenuCard({
  active,
  onClick,
  label,
  sub,
  art,
  locked = false,
  ariaLabel,
  index = 0,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  sub?: string;
  art: React.ReactNode;
  /** Garis putus-putus untuk pilihan yang masih terkunci (tetap bisa dibuka untuk mengintip). */
  locked?: boolean;
  ariaLabel?: string;
  /** Urutan kartu, supaya gerak ilustrasinya tidak serempak. */
  index?: number;
}) {
  const reduced = useReducedMotion();
  return (
    <button
      type="button"
      aria-pressed={active}
      aria-label={ariaLabel}
      onClick={() => {
        soundEffects.tactileClick();
        onClick();
      }}
      className={cn(
        "shrink-0 snap-start w-[88px] sm:w-24 rounded-2xl border-2 px-1.5 pt-2 pb-1.5 flex flex-col items-center gap-1 cursor-pointer transition-colors",
        active
          ? "bg-white border-[#58CC02] border-b-[5px] border-b-[#46A302]"
          : cn("bg-[#F7F3EB] border-[#E6DFD2] border-b-[4px] border-b-[#D4C9B4] hover:bg-white", locked && "border-dashed"),
        FOCUS
      )}
    >
      <motion.span
        aria-hidden="true"
        className="w-12 h-12 flex items-center justify-center pointer-events-none"
        animate={reduced ? undefined : active ? { y: [0, -6, 0], rotate: [-5, 5, -5] } : { y: [0, -2, 0], rotate: 0 }}
        transition={{ duration: active ? 1.1 : 2.8, repeat: Infinity, ease: "easeInOut", delay: active ? 0 : (index % 5) * 0.25 }}
      >
        {art}
      </motion.span>
      <span className="font-display text-[11px] font-extrabold text-[#3D352E] leading-tight text-center line-clamp-2 break-words">{label}</span>
      {sub && <span className="text-[10px] font-bold text-[#7A6E65] leading-tight text-center line-clamp-1">{sub}</span>}
    </button>
  );
}

/** Item contoh untuk tiap kategori (dipilih yang ilustrasinya sudah bergerak sendiri). */
const SLOT_SAMPLE: Record<AccessorySlot, string> = {
  head: "head_propeller_cap",
  outfit: "outfit_tee",
  face: "face_heart_cheeks",
  neck: "neck_whistle",
  prop: "prop_balloon_bunch",
  aura: "aura_sparkle_stars",
  background: "bg_picnic_park",
};

export type MenuSlot = "all" | "badge" | "shield" | AccessorySlot;

export function SlotArt({ slot }: { slot: MenuSlot }) {
  if (slot === "all") return <CozyIcon name="wardrobe_costume" size={44} />;
  if (slot === "badge") return <CozyIcon name="crown_sultan" size={44} />;
  if (slot === "shield") return <CozyIcon name="ice_shield" size={44} />;
  return <AccessoryPreviewIcon accessoryId={SLOT_SAMPLE[slot]} className="w-12 h-12" />;
}

const STAGE_TINT: Record<GrowthStage, string> = {
  1: "#FFF1D6",
  2: "#FFE27A",
  3: "#C3EFA4",
  4: "#BDE7FF",
  5: "#FFB5A8",
  6: "#E3B6FF",
  7: "#FFC800",
  8: "#8FE3C8",
};

export function StageArt({ stage, locked }: { stage: GrowthStage | "all"; locked?: boolean }) {
  if (stage === "all") return <CozyIcon name="boutique_shop" size={44} />;
  return (
    <span
      style={{ backgroundColor: locked ? "#EDE7DA" : STAGE_TINT[stage] }}
      className="relative w-11 h-11 rounded-full border-[3px] border-[#3D352E] flex items-center justify-center font-display text-xl font-extrabold text-[#3D352E]"
    >
      {stage}
      {locked && (
        <span className="absolute -right-2 -bottom-1.5">
          <CozyIcon name="lock_cozy" size={22} />
        </span>
      )}
    </span>
  );
}

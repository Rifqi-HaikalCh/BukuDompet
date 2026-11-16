"use client";

/**
 * Ilustrasi beranimasi sisi Anak SD (V6):
 * - `KidMenuArt`  : gambar kartu menu Cerita (Cerita Kamu, Games, Celengan, Peta).
 * - `GameArt`     : maskot mochi kecil untuk tiap permainan; ikon permainannya menari di atas kepala.
 * Pemandu bermain dan bercerita (Kak Lumi) ada di `GuideBuddy.tsx`.
 * Semua gerak mengikuti preferensi "kurangi gerak" lewat MotionConfig.
 */
import React from "react";
import { MotionConfig, motion, type Transition } from "framer-motion";
import { GlyphIcon, type GlyphName } from "@/components/illustrations/GlyphIcons";
import { PortalCardArt } from "@/components/portal/PortalCardArt";
import { PiggyBankIllustration } from "@/components/wallet/MochiCharacters";
import type { ArcadeCategoryId } from "@/lib/family-types";
import { hashString } from "@/lib/quest-engine";
import { cn } from "@/lib/utils";

const INK = "#3D352E";
const LINE = { stroke: INK, strokeWidth: 3, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const THIN = { stroke: INK, strokeWidth: 2, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const fb = { transformBox: "fill-box" as const, originX: 0.5, originY: 0.5 };
const loop = (duration: number, extra: Transition = {}): Transition => ({ duration, repeat: Infinity, ease: "easeInOut", ...extra });
const STAR = "M0 -7 L2 -2 L7 0 L2 2 L0 7 L-2 2 L-7 0 L-2 -2Z";
const HEART = "M0 5 C-9 -1 -5 -8 0 -3 C5 -8 9 -1 0 5Z";

function Twinkle({ x, y, s = 1, delay = 0, fill = "#FFC800" }: { x: number; y: number; s?: number; delay?: number; fill?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <motion.path
        d={STAR}
        fill={fill}
        {...THIN}
        strokeWidth={1.6}
        style={fb}
        animate={{ opacity: [0.2, 1, 0.2], scale: [0.6, 1.1, 0.6], rotate: [0, 40, 0] }}
        transition={loop(2.2, { delay })}
      />
    </g>
  );
}

/* ───────────────────────── Kartu menu ───────────────────────── */

export type KidMenuId = "story" | "games" | "piggy" | "map";

function GamepadArt({ active }: { active: boolean }) {
  const sp = active ? 0.9 : 1.8;
  return (
    <g>
      <ellipse cx={60} cy={108} rx={40} ry={5} fill={INK} opacity={0.12} />
      <motion.g style={fb} animate={{ y: [0, -5, 0], rotate: [-4, 4, -4] }} transition={loop(sp * 1.6)}>
        <path d="M22 46 Q22 34 36 34 H84 Q98 34 98 46 L106 80 Q108 96 94 96 Q86 96 80 84 H40 Q34 96 26 96 Q12 96 14 80Z" fill="#8FD3FF" {...LINE} />
        <path d="M22 46 Q22 34 36 34 H84 Q98 34 98 46 L99 52 H21Z" fill="#BCE3FF" opacity={0.9} />
        {/* tombol arah */}
        <path d="M34 56 h8 v-8 h8 v8 h8 v8 h-8 v8 h-8 v-8 h-8Z" fill="#FFFDF7" {...THIN} />
        {/* tombol aksi berkedip bergantian */}
        {[
          { x: 78, y: 54, c: "#FF8B7B", d: 0 },
          { x: 90, y: 62, c: "#FFC800", d: 0.25 },
          { x: 78, y: 70, c: "#7ED957", d: 0.5 },
          { x: 66, y: 62, c: "#CE82FF", d: 0.75 },
        ].map((b) => (
          <motion.circle key={`${b.x}-${b.y}`} cx={b.x} cy={b.y} r={5} fill={b.c} {...THIN} style={fb} animate={{ scale: [1, 1.35, 1] }} transition={loop(sp, { delay: b.d * sp })} />
        ))}
        {/* wajah mungil */}
        <circle cx={53} cy={41.5} r={1.8} fill={INK} />
        <circle cx={67} cy={41.5} r={1.8} fill={INK} />
        <path d="M57 43.5 Q60 46.5 63 43.5" fill="none" {...THIN} strokeWidth={1.8} />
      </motion.g>
      <Twinkle x={20} y={22} s={1.1} />
      <Twinkle x={100} y={20} s={0.9} delay={0.6} fill="#FF8B7B" />
      <Twinkle x={60} y={14} s={0.7} delay={1.1} fill="#7ED957" />
    </g>
  );
}

function MapArt({ active }: { active: boolean }) {
  const sp = active ? 1.1 : 2.2;
  return (
    <g>
      <ellipse cx={60} cy={110} rx={42} ry={5} fill={INK} opacity={0.12} />
      <motion.g style={fb} animate={{ y: [0, -3, 0], rotate: [-2, 2, -2] }} transition={loop(3)}>
        <path d="M12 34 L40 24 L80 36 L108 26 V92 L80 102 L40 90 L12 100Z" fill="#FFF4CE" {...LINE} />
        <path d="M40 24 V90 M80 36 V102" {...THIN} stroke="#D9B94A" />
        <path d="M12 34 L40 24 V52 L12 62Z" fill="#C3EFA4" opacity={0.85} />
        <path d="M80 70 L108 60 V92 L80 102Z" fill="#BCE3FF" opacity={0.9} />
        <motion.path
          d="M22 84 Q34 60 50 70 T78 56 T98 40"
          fill="none"
          stroke="#FF8B7B"
          strokeWidth={3.4}
          strokeLinecap="round"
          strokeDasharray="1 8"
          animate={{ strokeDashoffset: [0, -18] }}
          transition={{ duration: sp, repeat: Infinity, ease: "linear" }}
        />
        <path d="M18 80 l8 8 m0 -8 l-8 8" stroke="#C83E2B" strokeWidth={3} strokeLinecap="round" />
      </motion.g>
      <motion.g style={fb} animate={{ y: [0, -9, 0] }} transition={loop(sp * 0.6)}>
        <path d="M98 40 C88 26 88 14 98 14 C108 14 108 26 98 40Z" fill="#FF8B7B" {...LINE} />
        <circle cx={98} cy={23} r={3.6} fill="#FFFDF7" {...THIN} />
      </motion.g>
      <Twinkle x={30} y={16} s={0.9} delay={0.3} />
    </g>
  );
}

/** Gambar beranimasi untuk kartu menu Cerita. `active` membuatnya lebih heboh (disorot / terpilih). */
export function KidMenuArt({ id, active = false, className }: { id: KidMenuId; active?: boolean; className?: string }) {
  if (id === "story") return <PortalCardArt id="kas" kid active={active} className={className} />;
  if (id === "piggy") {
    return (
      <span className={cn("block", className)} aria-hidden="true">
        <PiggyBankIllustration variant="pipo" pct={72} label="" />
      </span>
    );
  }
  return (
    <MotionConfig reducedMotion="user">
      <svg viewBox="0 0 120 120" className={className} style={{ overflow: "visible" }} aria-hidden="true" focusable="false">
        {id === "games" ? <GamepadArt active={active} /> : <MapArt active={active} />}
      </svg>
    </MotionConfig>
  );
}

/* ───────────────────────── Maskot tiap permainan ───────────────────────── */

export const CATEGORY_ART: Record<ArcadeCategoryId, { body: string; dark: string; soft: string; decor: "star" | "coin" | "heart" | "leaf" }> = {
  language: { body: "#CE82FF", dark: "#A552DB", soft: "#F8F0FF", decor: "star" },
  money: { body: "#FFC800", dark: "#E5A400", soft: "#FFFBEB", decor: "coin" },
  empathy: { body: "#FF8B7B", dark: "#E06353", soft: "#FFF2F0", decor: "heart" },
  science: { body: "#7ED957", dark: "#46A302", soft: "#EFFBE6", decor: "leaf" },
};

function Decor({ kind, x, y, delay, color }: { kind: "star" | "coin" | "heart" | "leaf"; x: number; y: number; delay: number; color: string }) {
  const anim = { y: [0, -5, 0], opacity: [0.35, 1, 0.35], rotate: [-12, 12, -12] };
  const t = loop(2.4, { delay });
  if (kind === "coin") {
    return (
      <motion.g style={fb} animate={anim} transition={t}>
        <circle cx={x} cy={y} r={5} fill="#FFE27A" {...THIN} strokeWidth={1.6} />
        <path d={`M${x} ${y - 2.2} V${y + 2.2}`} stroke="#B58A00" strokeWidth={1.6} strokeLinecap="round" />
      </motion.g>
    );
  }
  if (kind === "leaf") {
    return (
      <motion.path d={`M${x - 5} ${y + 4} Q${x - 4} ${y - 6} ${x + 5} ${y - 5} Q${x + 5} ${y + 5} ${x - 5} ${y + 4}Z`} fill={color} {...THIN} strokeWidth={1.6} style={fb} animate={anim} transition={t} />
    );
  }
  return (
    <g transform={`translate(${x} ${y}) scale(0.8)`}>
      <motion.path d={kind === "heart" ? HEART : STAR} fill={kind === "heart" ? "#FF6B8A" : "#FFC800"} {...THIN} strokeWidth={1.8} style={fb} animate={anim} transition={t} />
    </g>
  );
}

const ICON_MOVES: readonly { animate: Record<string, number[]>; duration: number }[] = [
  { animate: { y: [0, -7, 0] }, duration: 1.5 },
  { animate: { rotate: [-12, 12, -12] }, duration: 1.7 },
  { animate: { scale: [1, 1.18, 1] }, duration: 1.3 },
  { animate: { y: [0, -9, 0, -3, 0], scaleY: [1, 1.06, 0.92, 1.02, 1] }, duration: 1.6 },
  { animate: { rotate: [0, 0, 360, 360], y: [0, -4, -4, 0] }, duration: 2.6 },
  { animate: { x: [-4, 4, -4], rotate: [-6, 6, -6] }, duration: 1.9 },
];

/**
 * Maskot mochi kecil berwarna kategori; ikon permainan menari di atas kepalanya.
 * Gerak ikon dan letak hiasan diturunkan dari `seedKey`, jadi tiap permainan punya gaya sendiri.
 */
export function GameArt({ seedKey, icon, category, active = false, size = 76, className }: { seedKey: string; icon: GlyphName; category: ArcadeCategoryId; active?: boolean; size?: number; className?: string }) {
  const pal = CATEGORY_ART[category];
  const h = hashString(seedKey);
  const move = ICON_MOVES[h % ICON_MOVES.length];
  const flip = (h >> 3) % 2 === 0;
  const speed = active ? 0.55 : 1;
  return (
    <MotionConfig reducedMotion="user">
      <span className={cn("relative block shrink-0", className)} style={{ width: size, height: size }} aria-hidden="true">
        <svg viewBox="0 0 96 96" className="absolute inset-0 w-full h-full" style={{ overflow: "visible" }} focusable="false">
          <circle cx={48} cy={48} r={46} fill={pal.soft} />
          <Decor kind={pal.decor} x={flip ? 14 : 82} y={22 + (h % 9)} delay={0} color={pal.body} />
          <Decor kind={pal.decor} x={flip ? 84 : 12} y={40 + ((h >> 4) % 10)} delay={0.8} color={pal.body} />
          <Decor kind="star" x={flip ? 76 : 20} y={12} delay={1.4} color={pal.body} />
          <ellipse cx={48} cy={90} rx={24} ry={3.5} fill={INK} opacity={0.12} />
          {/* badan mochi: mengintip dari bawah, bernapas pelan */}
          <motion.g style={{ ...fb, originY: 1 }} animate={{ scaleY: [1, 1.05, 1], scaleX: [1, 0.98, 1] }} transition={loop(2.2 * speed)}>
            <path d="M20 90 Q16 58 48 58 Q80 58 76 90Z" fill={pal.body} {...LINE} />
            <path d="M26 86 Q24 66 44 63" fill="none" stroke="#FFFFFF" strokeWidth={3} strokeLinecap="round" opacity={0.55} />
            {/* tangan terangkat memegang ikon */}
            <motion.path d="M26 68 Q18 58 26 52" fill="none" {...LINE} style={{ ...fb, originY: 1 }} animate={{ rotate: [-8, 8, -8] }} transition={loop(move.duration * speed)} />
            <motion.path d="M70 68 Q78 58 70 52" fill="none" {...LINE} style={{ ...fb, originY: 1 }} animate={{ rotate: [8, -8, 8] }} transition={loop(move.duration * speed)} />
            {/* wajah */}
            <motion.g style={fb} animate={{ scaleY: [1, 1, 0.1, 1, 1] }} transition={{ duration: 3.4, times: [0, 0.9, 0.94, 0.98, 1], repeat: Infinity, delay: (h % 7) * 0.3 }}>
              <ellipse cx={38} cy={74} rx={3.4} ry={4.2} fill={INK} />
              <ellipse cx={58} cy={74} rx={3.4} ry={4.2} fill={INK} />
              <circle cx={39.2} cy={72.4} r={1.2} fill="#FFFFFF" />
              <circle cx={59.2} cy={72.4} r={1.2} fill="#FFFFFF" />
            </motion.g>
            <ellipse cx={30} cy={80} rx={4.5} ry={2.6} fill="#FF8FA3" opacity={0.7} />
            <ellipse cx={66} cy={80} rx={4.5} ry={2.6} fill="#FF8FA3" opacity={0.7} />
            <path d={active ? "M43 79 Q48 87 53 79Z" : "M44 80 Q48 84 52 80"} fill={active ? "#C83E2B" : "none"} {...THIN} />
          </motion.g>
        </svg>
        <motion.span
          className="absolute left-1/2 top-[6%] -ml-[23%] w-[46%] h-[46%] flex items-center justify-center rounded-2xl bg-white border-2 border-[#3D352E] border-b-[4px]"
          animate={move.animate}
          transition={loop(move.duration * speed)}
        >
          <GlyphIcon name={icon} className="w-[72%] h-[72%]" />
        </motion.span>
      </span>
    </MotionConfig>
  );
}

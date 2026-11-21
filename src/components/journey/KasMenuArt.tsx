"use client";

/**
 * Gambar kartu menu Jurnal Kas (V5.9), sepadan dengan kartu menu sisi Anak SD:
 *  - "catat": buku catatan, pensil yang menulis sendiri, dan koin yang meloncat keluar.
 *  - "buku" : buku jurnal yang halamannya membalik, grafik batang tumbuh, dan kaca pembesar Inspektur Saku.
 * `active` = kartu sedang dibuka / disorot: gerakannya lebih cepat.
 */
import React from "react";
import { MotionConfig, motion, type Transition } from "framer-motion";
import { cn } from "@/lib/utils";

export type KasMenuId = "catat" | "buku";

const INK = "#3D352E";
const L = { stroke: INK, strokeWidth: 3, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const T = { ...L, strokeWidth: 2 };
const fb = (x = 0.5, y = 0.5) => ({ transformBox: "fill-box" as const, originX: x, originY: y });
const loop = (duration: number, extra: Transition = {}): Transition => ({ duration, repeat: Infinity, ease: "easeInOut", ...extra });

function CatatArt({ active }: { active: boolean }) {
  const sp = active ? 0.8 : 1.6;
  return (
    <g>
      <ellipse cx={60} cy={110} rx={38} ry={5} fill={INK} opacity={0.12} />
      <motion.g style={fb(0.5, 1)} animate={{ rotate: [-2, 2, -2] }} transition={loop(sp * 2)}>
        <rect x={22} y={24} width={66} height={80} rx={10} fill="#FFFDF7" {...L} />
        <rect x={22} y={24} width={66} height={16} rx={8} fill="#7ED957" {...T} />
        {[34, 54, 74].map((x) => (
          <circle key={x} cx={x} cy={24} r={4} fill="#FFFDF7" {...T} />
        ))}
        {[52, 64, 76, 88].map((y, i) => (
          <motion.path
            key={y}
            d={`M32 ${y} H${i === 3 ? 60 : 76}`}
            stroke={i === 3 ? "#58CC02" : "#B5A99A"}
            strokeWidth={3}
            strokeLinecap="round"
            animate={{ pathLength: [0, 1, 1, 0] }}
            transition={loop(sp * 3.2, { delay: i * 0.35, times: [0, 0.35, 0.85, 1] })}
          />
        ))}
      </motion.g>
      <motion.g animate={{ x: [0, 20, 6, 22, 0], y: [0, 4, 14, 22, 30] }} transition={loop(sp * 3.2)}>
        <path d="M74 44 L96 22 L104 30 L82 52Z" fill="#FFC800" {...T} />
        <path d="M96 22 L100 18 L108 26 L104 30Z" fill="#FF8B7B" {...T} />
        <path d="M74 44 L70 56 L82 52Z" fill="#FFE7A3" {...T} />
      </motion.g>
      {[0, 1, 2].map((i) => (
        <motion.g key={i} animate={{ y: [8, -22], x: [0, (i - 1) * 14], opacity: [0, 1, 0], rotate: [0, 120] }} transition={loop(sp * 2.4, { delay: i * 0.6, ease: "easeOut" })} style={fb()}>
          <circle cx={98} cy={84} r={7} fill="#FFC800" {...T} />
          <path d="M98 80 V88" stroke={INK} strokeWidth={1.6} strokeLinecap="round" />
        </motion.g>
      ))}
    </g>
  );
}

function BukuArt({ active }: { active: boolean }) {
  const sp = active ? 0.8 : 1.6;
  return (
    <g>
      <ellipse cx={60} cy={110} rx={40} ry={5} fill={INK} opacity={0.12} />
      <path d="M60 40 Q40 28 14 34 V98 Q40 92 60 104 Q80 92 106 98 V34 Q80 28 60 40Z" fill="#FFFDF7" {...L} />
      <path d="M60 40 V104" {...T} />
      {/* grafik batang di halaman kiri */}
      <path d="M22 88 H52" {...T} />
      {[
        { x: 27, h: 26, c: "#FF8B7B" },
        { x: 37, h: 18, c: "#FFC800" },
        { x: 47, h: 30, c: "#38B6FF" },
      ].map((b, i) => (
        <motion.rect key={b.x} x={b.x - 3.5} width={7} rx={2} fill={b.c} {...T} strokeWidth={1.6} initial={{ y: 88, height: 0 }} animate={{ y: [88, 88 - b.h, 88 - b.h], height: [0, b.h, b.h] }} transition={loop(sp * 2.6, { delay: i * 0.2, times: [0, 0.4, 1] })} />
      ))}
      {/* halaman kanan berisi garis */}
      {[52, 62, 72, 82].map((y) => (
        <path key={y} d={`M68 ${y} H${y === 82 ? 88 : 98}`} stroke="#B5A99A" strokeWidth={2.6} strokeLinecap="round" />
      ))}
      {/* halaman yang membalik */}
      <motion.path d="M60 40 Q80 28 106 34 V98 Q80 92 60 104Z" fill="#BCE3FF" fillOpacity={0.9} {...T} style={fb(0, 0.5)} animate={{ scaleX: [1, 1, -1, -1, 1] }} transition={loop(sp * 4, { times: [0, 0.3, 0.5, 0.8, 1] })} />
      {/* kaca pembesar */}
      <motion.g animate={{ x: [0, -40, 0], y: [0, 8, 0], rotate: [0, -10, 0] }} transition={loop(sp * 3.6)} style={fb()}>
        <circle cx={92} cy={22} r={12} fill="#EEF8FF" fillOpacity={0.8} {...L} />
        <path d="M100 31 L110 41" {...L} strokeWidth={5} />
      </motion.g>
    </g>
  );
}

export function KasMenuArt({ id, active = false, className }: { id: KasMenuId; active?: boolean; className?: string }) {
  return (
    <MotionConfig reducedMotion="user">
      <svg viewBox="0 0 120 120" className={cn("block", className)} aria-hidden="true" style={{ overflow: "visible" }}>
        {id === "catat" ? <CatatArt active={active} /> : <BukuArt active={active} />}
      </svg>
    </MotionConfig>
  );
}

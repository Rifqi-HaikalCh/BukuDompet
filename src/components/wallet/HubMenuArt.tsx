"use client";

/**
 * Gambar kartu menu halaman Dompet & Celengan (V6.0), satu gaya dengan menu Jurnal Kas dan menu Cerita anak:
 *  - "dompet"  : dompet kulit terbuka, kartu rekening keluar-masuk kantong, koin melompat.
 *  - "celengan": rak kayu dengan celengan babi yang menerima koin dan bergoyang.
 *  - "darurat" : kotak P3K uang dengan pelampung yang berayun dan tanda plus yang berdenyut.
 * `active` = kartu sedang dibuka / disorot: gerakannya lebih cepat.
 */
import React from "react";
import { MotionConfig, motion, type Transition } from "framer-motion";
import { cn } from "@/lib/utils";

export type HubMenuId = "dompet" | "celengan" | "darurat";

const INK = "#3D352E";
const L = { stroke: INK, strokeWidth: 3, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const T = { ...L, strokeWidth: 2 };
const fb = (x = 0.5, y = 0.5) => ({ transformBox: "fill-box" as const, originX: x, originY: y });
const loop = (duration: number, extra: Transition = {}): Transition => ({ duration, repeat: Infinity, ease: "easeInOut", ...extra });

function DompetArt({ active }: { active: boolean }) {
  const sp = active ? 0.8 : 1.6;
  const cards = [
    { c: "#38B6FF", d: 0 },
    { c: "#58CC02", d: 0.4 },
    { c: "#FFC800", d: 0.8 },
  ];
  return (
    <g>
      <ellipse cx={60} cy={110} rx={42} ry={5} fill={INK} opacity={0.12} />
      {/* bagian belakang dompet */}
      <rect x={14} y={42} width={92} height={60} rx={12} fill="#A0583F" {...L} />
      {/* kartu-kartu rekening di kantong */}
      {cards.map((k, i) => (
        <motion.g key={i} animate={{ y: [0, -14 - i * 2, 0] }} transition={loop(sp * 2.4, { delay: k.d, times: [0, 0.4, 1] })}>
          <rect x={24 + i * 8} y={34 - i * 4} width={56} height={34} rx={6} fill={k.c} {...T} />
          <rect x={30 + i * 8} y={40 - i * 4} width={10} height={7} rx={2} fill="#FFE7A3" {...T} strokeWidth={1.4} />
          <path d={`M${30 + i * 8} ${58 - i * 4} H${60 + i * 8}`} stroke="#fff" strokeWidth={2.4} strokeLinecap="round" opacity={0.8} />
        </motion.g>
      ))}
      {/* kantong depan */}
      <path d="M14 62 H106 V90 Q106 102 94 102 H26 Q14 102 14 90Z" fill="#C86D51" {...L} />
      <path d="M22 70 H98" stroke="#FFE7A3" strokeWidth={2} strokeDasharray="4 4" strokeLinecap="round" />
      <motion.g style={fb()} animate={{ scale: [1, 1.12, 1] }} transition={loop(sp * 1.6)}>
        <rect x={86} y={76} width={18} height={14} rx={5} fill="#FFC800" {...T} />
        <circle cx={95} cy={83} r={2.4} fill={INK} />
      </motion.g>
      {[0, 1].map((i) => (
        <motion.g key={i} style={fb()} animate={{ y: [0, -26, 0], x: [0, i ? 10 : -10, 0], opacity: [0, 1, 0], rotate: [0, 180, 360] }} transition={loop(sp * 2.2, { delay: 0.5 + i * 0.7 })}>
          <circle cx={i ? 92 : 30} cy={50} r={6} fill="#FFC800" {...T} />
        </motion.g>
      ))}
    </g>
  );
}

function CelenganArt({ active }: { active: boolean }) {
  const sp = active ? 0.8 : 1.6;
  return (
    <g>
      {/* rak kayu */}
      <rect x={8} y={96} width={104} height={9} rx={3} fill="#C98B52" {...L} />
      <path d="M18 105 V114 M102 105 V114" {...L} />
      {/* celengan kecil di kiri */}
      <motion.g style={fb(0.5, 1)} animate={{ rotate: [0, -4, 4, 0] }} transition={loop(sp * 2.4, { delay: 0.6 })}>
        <ellipse cx={24} cy={86} rx={12} ry={10} fill="#BCE3FF" {...T} />
        <circle cx={20} cy={84} r={1.6} fill={INK} />
        <path d="M24 77 h4" {...T} />
      </motion.g>
      {/* celengan babi utama */}
      <motion.g style={fb(0.5, 1)} animate={{ rotate: [0, -3, 3, -2, 0], y: [0, -2, 0] }} transition={loop(sp * 2, { times: [0, 0.55, 0.7, 0.85, 1] })}>
        <ellipse cx={64} cy={74} rx={30} ry={22} fill="#F4ACB7" {...L} />
        <path d="M44 92 v4 M56 94 v3 M74 94 v3 M86 92 v4" {...L} />
        <ellipse cx={92} cy={72} rx={6} ry={7} fill="#E58C9B" {...T} />
        <circle cx={91} cy={71} r={1.2} fill={INK} />
        <circle cx={93.5} cy={73} r={1.2} fill={INK} />
        <path d="M48 56 l-4 -9 l10 5Z M74 54 l6 -8 l2 10Z" fill="#E58C9B" {...T} />
        <circle cx={80} cy={66} r={2.4} fill={INK} />
        <path d="M56 54 h14" stroke={INK} strokeWidth={3.4} strokeLinecap="round" />
      </motion.g>
      {/* koin masuk */}
      <motion.g style={fb()} animate={{ y: [-30, 4, 4], opacity: [0, 1, 0], rotate: [0, 0, 90] }} transition={loop(sp * 2, { times: [0, 0.5, 0.7] })}>
        <circle cx={63} cy={40} r={8} fill="#FFC800" {...T} />
        <path d="M63 35 v10" stroke={INK} strokeWidth={1.8} strokeLinecap="round" />
      </motion.g>
      {/* bintang impian */}
      <motion.path d="M104 30 l3 6 6 1 -4.5 4 1 6 -5.5 -3 -5.5 3 1 -6 -4.5 -4 6 -1Z" fill="#FFC800" {...T} style={fb()} animate={{ scale: [0.8, 1.15, 0.8], rotate: [0, 20, 0] }} transition={loop(sp * 1.8)} />
    </g>
  );
}

function DaruratArt({ active }: { active: boolean }) {
  const sp = active ? 0.8 : 1.6;
  return (
    <g>
      <ellipse cx={60} cy={110} rx={40} ry={5} fill={INK} opacity={0.12} />
      <motion.g style={fb(0.5, 1)} animate={{ y: [0, -3, 0] }} transition={loop(sp * 1.8)}>
        <rect x={22} y={48} width={76} height={56} rx={10} fill="#FF8B7B" {...L} />
        <path d="M46 48 V40 Q46 34 52 34 H68 Q74 34 74 40 V48" fill="none" {...L} />
        <motion.g style={fb()} animate={{ scale: [1, 1.18, 1] }} transition={loop(sp * 1.2)}>
          <rect x={52} y={62} width={16} height={30} rx={3} fill="#fff" {...T} />
          <rect x={45} y={69} width={30} height={16} rx={3} fill="#fff" {...T} />
        </motion.g>
      </motion.g>
      {/* pelampung berayun */}
      <motion.g style={fb(0.5, 0)} animate={{ rotate: [-12, 12, -12] }} transition={loop(sp * 2.2)}>
        <path d="M100 14 V26" {...T} />
        <circle cx={100} cy={38} r={12} fill="#fff" {...T} />
        <circle cx={100} cy={38} r={5} fill="#FFFDF7" {...T} />
        <path d="M100 26 v7 M100 43 v7 M88 38 h7 M105 38 h7" stroke="#FF4B4B" strokeWidth={4} />
      </motion.g>
      {/* hati */}
      <motion.path d="M24 30 c-6 -8 -16 0 -8 8 l8 7 8 -7 c8 -8 -2 -16 -8 -8Z" fill="#FF9EB5" {...T} style={fb()} animate={{ y: [0, -10, 0], opacity: [0.6, 1, 0.6], scale: [0.9, 1.1, 0.9] }} transition={loop(sp * 2)} />
    </g>
  );
}

export function HubMenuArt({ id, active = false, className }: { id: HubMenuId; active?: boolean; className?: string }) {
  return (
    <MotionConfig reducedMotion="user">
      <svg viewBox="0 0 120 120" className={cn("block", className)} aria-hidden="true" style={{ overflow: "visible" }}>
        {id === "dompet" ? <DompetArt active={active} /> : id === "celengan" ? <CelenganArt active={active} /> : <DaruratArt active={active} />}
      </svg>
    </MotionConfig>
  );
}

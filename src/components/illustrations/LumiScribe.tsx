"use client";

/**
 * Kak Lumi si juru catat (V5.8): pemandu yang sama dengan penjaga Games Anak SD, kini memegang buku catatan
 * di modal Catat Jurnal Kas.
 *  - `writing`  : setiap kali isian berubah, pensil Kak Lumi menulis dan garis catatan bertambah.
 *  - balon ucapan: petunjuk singkat, validasi (nominal belum diisi, kategori belum punya dompet), dan ucapan
 *    selamat saat kas tersimpan. `children` dipakai untuk tombol aksi di dalam balon.
 * Bukan Pet anak, supaya terasa sebagai "asisten pencatat".
 */
import React, { useEffect, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { GuideCharacter, GUIDE_NAME, type BuddyCheer } from "@/components/schoolchild/GuideBuddy";
import { cn } from "@/lib/utils";

export type ScribeMood = "idle" | "writing" | "ask" | "oops" | "yay" | "think" | "wow";

const EXPR: Record<ScribeMood, BuddyCheer> = {
  idle: "idle",
  writing: "think",
  ask: "ask",
  oops: "oops",
  yay: "yay",
  think: "think",
  wow: "wow",
};

const BUBBLE: Record<ScribeMood, string> = {
  idle: "bg-white border-[#D4C9B4]",
  writing: "bg-white border-[#D4C9B4]",
  think: "bg-white border-[#D4C9B4]",
  ask: "bg-[#EEF8FF] border-[#9BD3FF]",
  oops: "bg-[#FFF7E6] border-[#F5C84C]",
  yay: "bg-[#EFFBE6] border-[#9ED87A]",
  wow: "bg-[#FFF3E0] border-[#FFC27A]",
};

/** Buku catatan + pensil yang dipegang Kak Lumi. `lines` = banyaknya baris yang sudah tertulis (maks. 4). */
function Notepad({ writing, lines, stamp }: { writing: boolean; lines: number; stamp: boolean }) {
  const shown = Math.min(4, Math.max(0, lines));
  return (
    <svg viewBox="0 0 52 46" className="w-full h-full" aria-hidden style={{ overflow: "visible" }}>
      <g transform="rotate(-8 26 26)">
        <rect x={4} y={6} width={38} height={36} rx={4} fill="#FFFDF5" stroke="#3D352E" strokeWidth={2.4} />
        <rect x={4} y={6} width={38} height={7} rx={3} fill="#FF8B7B" stroke="#3D352E" strokeWidth={2.4} />
        {[0, 1, 2].map((i) => (
          <circle key={i} cx={13 + i * 10} cy={6} r={2} fill="#FFFDF5" stroke="#3D352E" strokeWidth={1.6} />
        ))}
        {[0, 1, 2, 3].map((i) => (
          <line key={`g${i}`} x1={9} x2={37} y1={19 + i * 6} y2={19 + i * 6} stroke="#E6DFD2" strokeWidth={1.4} />
        ))}
        {Array.from({ length: shown }).map((_, i) => (
          <motion.path
            key={`w${i}`}
            d={`M9 ${18 + i * 6} q3 -2 6 0 t6 0 t6 0 t${i % 2 ? 4 : 8} 0`}
            fill="none"
            stroke="#1E88E5"
            strokeWidth={1.8}
            strokeLinecap="round"
            initial={{ pathLength: i === shown - 1 ? 0 : 1 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.7, ease: "easeOut" }}
          />
        ))}
        <AnimatePresence>
          {stamp && (
            <motion.g initial={{ scale: 2.2, opacity: 0, rotate: -30 }} animate={{ scale: 1, opacity: 1, rotate: -12 }} exit={{ opacity: 0 }} transition={{ type: "spring", stiffness: 320, damping: 14 }} style={{ transformBox: "fill-box", transformOrigin: "50% 50%" }}>
              <circle cx={30} cy={30} r={9} fill="none" stroke="#46A302" strokeWidth={2.4} />
              <path d="M25.5 30 l3 3 l6 -6.5" fill="none" stroke="#46A302" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
            </motion.g>
          )}
        </AnimatePresence>
      </g>
      {/* pensil */}
      <motion.g
        animate={writing ? { x: [0, 10, 2, 12, 0], y: [0, 1, 6, 7, 12], rotate: [0, 6, -4, 6, 0] } : { x: 6, y: -6, rotate: -10 }}
        transition={writing ? { duration: 0.9, repeat: Infinity, ease: "easeInOut" } : { type: "spring", stiffness: 200, damping: 16 }}
        style={{ transformBox: "fill-box", transformOrigin: "10% 90%" }}
      >
        <g transform="translate(22 4) rotate(35)">
          <rect x={0} y={0} width={6} height={24} rx={1.5} fill="#FFC800" stroke="#3D352E" strokeWidth={2} />
          <rect x={0} y={-4} width={6} height={5} rx={1.5} fill="#FF9FB5" stroke="#3D352E" strokeWidth={2} />
          <path d="M0 24 L3 31 L6 24Z" fill="#F7E3C1" stroke="#3D352E" strokeWidth={2} strokeLinejoin="round" />
          <path d="M2 28.6 L3 31 L4 28.6Z" fill="#3D352E" />
        </g>
      </motion.g>
    </svg>
  );
}

export function LumiScribe({
  mood,
  text,
  burstKey = 0,
  lines = 0,
  stamp = false,
  children,
  className,
}: {
  mood: ScribeMood;
  text: React.ReactNode;
  burstKey?: number;
  lines?: number;
  stamp?: boolean;
  children?: React.ReactNode;
  className?: string;
}) {
  const textKey = typeof text === "string" ? text : `${mood}-${burstKey}`;
  const [talking, setTalking] = useState(false);
  useEffect(() => {
    setTalking(true);
    const len = typeof text === "string" ? text.length : 40;
    const id = window.setTimeout(() => setTalking(false), Math.max(800, Math.min(2200, len * 40)));
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [textKey]);

  const writing = mood === "writing";
  return (
    <MotionConfig reducedMotion="user">
      <div className={cn("flex items-end gap-2 min-w-0", className)}>
        <div className="relative shrink-0 w-[60px] h-[66px]">
          <GuideCharacter expr={EXPR[mood]} talking={talking && !writing} moveKey={burstKey} className="w-full h-full" />
          <motion.div
            className="absolute -left-2 bottom-0 w-[34px] h-[30px]"
            animate={writing ? { rotate: [0, -2, 1, 0] } : { rotate: 0 }}
            transition={writing ? { duration: 0.5, repeat: Infinity } : undefined}
          >
            <Notepad writing={writing} lines={lines} stamp={stamp} />
          </motion.div>
        </div>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={textKey}
            initial={{ opacity: 0, scale: 0.88, x: -8 }}
            animate={{ opacity: 1, scale: 1, x: mood === "oops" ? [0, -4, 4, -2, 0] : 0 }}
            exit={{ opacity: 0, scale: 0.92 }}
            transition={{ type: "spring", stiffness: 420, damping: 24, x: { type: "tween", duration: 0.4 } }}
            style={{ transformOrigin: "0% 100%" }}
            className={cn("relative mb-1 min-w-0 flex-1 rounded-2xl rounded-bl-md border-2 border-b-[4px] px-3 py-1.5", BUBBLE[mood])}
            role="status"
            aria-live="polite"
          >
            <span className="block text-[10px] font-display font-extrabold uppercase tracking-wide text-[#1F7A6B] leading-none mb-0.5">{GUIDE_NAME}</span>
            <span className="block font-display text-xs sm:text-[13px] font-extrabold text-[#3D352E] leading-snug break-words">{text}</span>
            {children && <div className="mt-1.5 flex flex-wrap gap-1.5">{children}</div>}
          </motion.div>
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}

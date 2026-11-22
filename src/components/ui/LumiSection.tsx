"use client";

/**
 * Kartu bagian yang bisa dibuka-tutup, dengan Kak Lumi dan alat peraga beranimasi di kepala kartu (V5.9).
 * Dipakai halaman Buku Jurnal (sisi kas) dan halaman Pemantauan (Supervisor), supaya halaman padat informasi
 * tampil sebagai daftar judul ringkas: isi baru dirender ketika kartunya dibuka.
 *
 *  - `art`     : alat peraga yang dipegang/ditunjuk Kak Lumi (target, kalkulator, struk, kaca pembesar, ...).
 *  - `summary` : satu angka/label ringkas yang tetap terlihat walau kartu tertutup.
 *  - `storeKey`: bila diisi, status buka/tutup diingat di perangkat ini (kenyamanan saja, aman bila gagal).
 */
import React, { useEffect, useId, useState } from "react";
import { AnimatePresence, MotionConfig, motion, type Transition } from "framer-motion";
import { GuideCharacter, type BuddyCheer } from "@/components/schoolchild/GuideBuddy";
import { GlyphInline } from "@/components/illustrations/GlyphIcons";
import { soundEffects } from "@/lib/sound-effects";
import { cn } from "@/lib/utils";

export type SectionArtId =
  | "target"
  | "calc"
  | "receipt"
  | "history"
  | "detective"
  | "calendar"
  | "wallet"
  | "chart"
  | "bell"
  | "coins"
  | "income"
  | "book"
  | "piggy"
  | "game"
  | "pen";

const INK = "#3D352E";
const L = { stroke: INK, strokeWidth: 2.4, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const T = { ...L, strokeWidth: 1.8 };
const fb = (x = 0.5, y = 0.5) => ({ transformBox: "fill-box" as const, originX: x, originY: y });
const loop = (duration: number, extra: Transition = {}): Transition => ({ duration, repeat: Infinity, ease: "easeInOut", ...extra });

/** Alat peraga kecil (viewBox 64×64). `on` = kartu terbuka: gerakannya lebih bersemangat. */
export function SectionProp({ id, on = false }: { id: SectionArtId; on?: boolean }) {
  const sp = on ? 0.7 : 1.3;
  switch (id) {
    case "target":
      return (
        <g>
          {[22, 15, 8].map((r, i) => (
            <circle key={r} cx={30} cy={34} r={r} fill={i % 2 ? "#FFFDF7" : "#FF8B7B"} {...T} />
          ))}
          <motion.g style={fb(1, 0.5)} animate={{ x: [10, 0, 0, 10], opacity: [0, 1, 1, 0] }} transition={loop(sp * 2.2, { times: [0, 0.25, 0.85, 1] })}>
            <path d="M31 33 L56 22" {...L} />
            <path d="M52 18 L60 20 L56 26" fill="#FFC800" {...T} />
          </motion.g>
        </g>
      );
    case "calc":
      return (
        <g>
          <rect x={14} y={8} width={36} height={50} rx={7} fill="#8FD3FF" {...L} />
          <rect x={19} y={13} width={26} height={11} rx={3} fill="#EFFBE6" {...T} />
          <motion.path d="M24 19 h12" stroke="#2E6F00" strokeWidth={2.6} strokeLinecap="round" animate={{ pathLength: [0.2, 1, 0.2] }} transition={loop(sp * 1.6)} />
          {[0, 1, 2].flatMap((r) =>
            [0, 1, 2].map((c) => (
              <motion.rect
                key={`${r}-${c}`}
                x={19 + c * 9}
                y={29 + r * 9}
                width={7}
                height={6}
                rx={1.6}
                fill={r === 2 && c === 2 ? "#FFC800" : "#FFFDF7"}
                {...T}
                strokeWidth={1.3}
                animate={{ opacity: [1, 0.35, 1] }}
                transition={loop(sp * 1.5, { delay: (r * 3 + c) * 0.12 })}
              />
            ))
          )}
        </g>
      );
    case "receipt":
      return (
        <g>
          <motion.g animate={{ y: [6, -2, 6] }} transition={loop(sp * 2)}>
            <path d="M16 6 H48 V56 l-4 -3 -4 3 -4 -3 -4 3 -4 -3 -4 3 -4 -3 -4 3Z" fill="#FFFDF7" {...L} />
            {[16, 24, 32].map((y, i) => (
              <motion.path key={y} d={`M22 ${y} H${i === 2 ? 34 : 42}`} stroke="#B5A99A" strokeWidth={2.4} strokeLinecap="round" animate={{ pathLength: [0, 1] }} transition={loop(sp * 2, { delay: i * 0.2 })} />
            ))}
            <path d="M22 42 H42" stroke="#C83E2B" strokeWidth={3} strokeLinecap="round" />
          </motion.g>
        </g>
      );
    case "history":
      return (
        <g>
          <rect x={10} y={20} width={32} height={36} rx={4} fill="#FFE7A3" {...T} transform="rotate(-8 26 38)" />
          <rect x={16} y={14} width={32} height={38} rx={4} fill="#FFFDF7" {...L} />
          <path d="M22 24 H42 M22 31 H38 M22 38 H40" stroke="#B5A99A" strokeWidth={2.2} strokeLinecap="round" />
          <circle cx={46} cy={46} r={12} fill="#BCE3FF" {...L} />
          <motion.path d="M46 46 V39" {...L} style={fb(0.5, 1)} animate={{ rotate: 360 }} transition={{ duration: sp * 4, repeat: Infinity, ease: "linear" }} />
          <motion.path d="M46 46 L51 48" {...L} style={fb(0, 0.5)} animate={{ rotate: 360 }} transition={{ duration: sp * 24, repeat: Infinity, ease: "linear" }} />
        </g>
      );
    case "detective":
      return (
        <g>
          <path d="M8 54 H56" stroke="#E6DFD2" strokeWidth={3} strokeLinecap="round" />
          {[14, 26, 38].map((x, i) => (
            <circle key={x} cx={x} cy={46} r={3} fill={i === 1 ? "#FF8B7B" : "#FFC800"} {...T} strokeWidth={1.2} />
          ))}
          <motion.g animate={{ x: [-6, 16, -6], rotate: [-8, 6, -8] }} transition={loop(sp * 2.6)} style={fb()}>
            <circle cx={24} cy={30} r={12} fill="#EEF8FF" fillOpacity={0.85} {...L} />
            <path d="M33 39 L42 48" {...L} strokeWidth={4.5} />
            <path d="M18 25 Q21 21 25 21" fill="none" stroke="#FFF" strokeWidth={2.4} strokeLinecap="round" />
          </motion.g>
        </g>
      );
    case "calendar":
      return (
        <g>
          <rect x={10} y={12} width={44} height={42} rx={7} fill="#FFFDF7" {...L} />
          <path d="M10 24 H54" {...L} />
          <rect x={10} y={12} width={44} height={12} rx={6} fill="#FF8B7B" {...T} />
          <path d="M22 8 V16 M42 8 V16" {...L} />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <motion.circle key={i} cx={18 + (i % 3) * 14} cy={33 + Math.floor(i / 3) * 11} r={3.4} fill={i === 4 ? "#58CC02" : "#E6DFD2"} animate={i === 4 ? { scale: [1, 1.5, 1] } : undefined} transition={loop(sp)} style={fb()} />
          ))}
        </g>
      );
    case "wallet":
      return (
        <g>
          <motion.rect x={16} y={8} width={26} height={16} rx={3} fill="#9ED87A" {...T} animate={{ y: [12, 4, 12] }} transition={loop(sp * 1.8)} />
          <rect x={8} y={18} width={48} height={36} rx={8} fill="#CE82FF" {...L} />
          <rect x={38} y={30} width={18} height={12} rx={5} fill="#E8C8FF" {...T} />
          <circle cx={46} cy={36} r={2.4} fill={INK} />
        </g>
      );
    case "chart":
      return (
        <g>
          <path d="M8 56 H58 M10 54 V8" {...L} />
          {[
            { x: 15, h: 30, c: "#FF8B7B" },
            { x: 27, h: 20, c: "#FFC800" },
            { x: 39, h: 13, c: "#38B6FF" },
            { x: 51, h: 8, c: "#58CC02" },
          ].map((b, i) => (
            <motion.rect key={b.x} x={b.x - 4} width={9} rx={2} fill={b.c} {...T} style={fb(0.5, 1)} initial={{ y: 55, height: 0 }} animate={{ y: [55, 55 - b.h, 55 - b.h], height: [0, b.h, b.h] }} transition={loop(sp * 2.4, { delay: i * 0.15, times: [0, 0.4, 1] })} />
          ))}
        </g>
      );
    case "bell":
      return (
        <g>
          <motion.g style={fb(0.5, 0)} animate={{ rotate: on ? [-16, 16, -16] : [-6, 6, -6] }} transition={loop(sp * 0.9)}>
            <path d="M32 8 C18 8 16 22 16 32 L10 44 H54 L48 32 C48 22 46 8 32 8Z" fill="#FFC800" {...L} />
            <circle cx={32} cy={50} r={5} fill="#E5A400" {...T} />
          </motion.g>
          <motion.circle cx={50} cy={12} r={6} fill="#FF4B4B" {...T} animate={{ scale: [1, 1.25, 1] }} transition={loop(sp)} style={fb()} />
        </g>
      );
    case "coins":
      return (
        <g>
          {[0, 1, 2, 3].map((i) => (
            <motion.ellipse key={i} cx={30} cy={52 - i * 8} rx={16} ry={6} fill="#FFC800" {...T} initial={false} animate={{ y: [-(i + 1) * 6, 0, 0], opacity: [0, 1, 1] }} transition={loop(sp * 2.4, { delay: i * 0.2, times: [0, 0.3, 1] })} />
          ))}
          <motion.path d="M50 14 l3 6 6 1 -4.5 4 1 6 -5.5 -3 -5.5 3 1 -6 -4.5 -4 6 -1Z" fill="#FFF4C7" {...T} animate={{ rotate: [0, 30, 0], scale: [0.8, 1.1, 0.8] }} transition={loop(sp * 1.4)} style={fb()} />
        </g>
      );
    case "income":
      return (
        <g>
          <path d="M10 40 Q32 60 54 40 L50 34 H14Z" fill="#9ED87A" {...L} />
          <motion.g animate={{ y: [-14, 14], opacity: [0, 1, 0] }} transition={loop(sp * 1.4, { ease: "easeIn" })}>
            <circle cx={32} cy={18} r={8} fill="#FFC800" {...T} />
            <path d="M32 13 V23" stroke={INK} strokeWidth={1.8} strokeLinecap="round" />
          </motion.g>
          <path d="M18 30 L14 24 M46 30 L50 24" stroke="#58CC02" strokeWidth={2.4} strokeLinecap="round" />
        </g>
      );
    case "book":
      return (
        <g>
          <path d="M32 16 Q20 8 8 12 V52 Q20 48 32 56 Q44 48 56 52 V12 Q44 8 32 16Z" fill="#FFFDF7" {...L} />
          <path d="M32 16 V56" {...T} />
          <motion.path d="M32 16 Q44 8 56 12 V52 Q44 48 32 56Z" fill="#BCE3FF" {...T} style={fb(0, 0.5)} animate={{ scaleX: [1, -0.1, 1] }} transition={loop(sp * 2.4)} />
          <path d="M14 24 H26 M14 32 H24 M14 40 H26" stroke="#B5A99A" strokeWidth={2} strokeLinecap="round" />
        </g>
      );
    case "piggy":
      return (
        <g>
          <motion.circle cx={32} cy={4} r={5} fill="#FFC800" {...T} animate={{ y: [0, 20], opacity: [1, 0] }} transition={loop(sp * 1.4, { ease: "easeIn" })} />
          <ellipse cx={32} cy={38} rx={22} ry={17} fill="#FFB3C7" {...L} />
          <path d="M26 22 H38" stroke={INK} strokeWidth={3} strokeLinecap="round" />
          <ellipse cx={53} cy={38} rx={5} ry={6} fill="#FF9FB5" {...T} />
          <circle cx={40} cy={34} r={2} fill={INK} />
          <path d="M18 52 V58 M44 52 V58" {...L} />
        </g>
      );
    case "game":
      return (
        <g>
          <motion.g style={fb()} animate={{ y: [0, -3, 0], rotate: [-5, 5, -5] }} transition={loop(sp * 1.6)}>
            <path d="M12 26 Q12 18 20 18 H44 Q52 18 52 26 L56 44 Q57 54 49 54 Q44 54 41 47 H23 Q20 54 15 54 Q7 54 8 44Z" fill="#8FD3FF" {...L} />
            <path d="M18 32 h4 v-4 h4 v4 h4 v4 h-4 v4 h-4 v-4 h-4Z" fill="#FFFDF7" {...T} />
            {[
              { x: 42, y: 30, c: "#FF8B7B", d: 0 },
              { x: 47, y: 36, c: "#FFC800", d: 0.3 },
              { x: 37, y: 36, c: "#7ED957", d: 0.6 },
            ].map((b) => (
              <motion.circle key={b.x + b.y} cx={b.x} cy={b.y} r={3} fill={b.c} {...T} style={fb()} animate={{ scale: [1, 1.35, 1] }} transition={loop(sp, { delay: b.d * sp })} />
            ))}
          </motion.g>
          <motion.path d="M54 6 l2 5 l5 2 l-5 2 l-2 5 l-2 -5 l-5 -2 l5 -2Z" fill="#FFC800" {...T} style={fb()} animate={{ scale: [0.6, 1.1, 0.6], rotate: [0, 45, 0] }} transition={loop(sp * 1.4)} />
        </g>
      );
    case "pen":
    default:
      return (
        <g>
          <rect x={10} y={12} width={36} height={44} rx={5} fill="#FFFDF7" {...L} />
          {[22, 30, 38].map((y, i) => (
            <motion.path key={y} d={`M16 ${y} H38`} stroke="#B5A99A" strokeWidth={2.2} strokeLinecap="round" animate={{ pathLength: [0, 1, 1] }} transition={loop(sp * 2, { delay: i * 0.3, times: [0, 0.5, 1] })} />
          ))}
          <motion.g animate={{ x: [0, 16, 0], y: [0, 8, 16] }} transition={loop(sp * 2)}>
            <path d="M40 14 L52 4 L58 10 L46 20Z" fill="#FFC800" {...T} />
            <path d="M40 14 L38 22 L46 20" fill="#FFE7A3" {...T} />
          </motion.g>
        </g>
      );
  }
}

/** Kak Lumi + alat peraga dalam satu panggung kecil. */
export function LumiWithProp({ art, mood = "idle", on = false, className }: { art: SectionArtId; mood?: BuddyCheer; on?: boolean; className?: string }) {
  return (
    <span className={cn("relative inline-flex items-end shrink-0", className)} aria-hidden="true">
      <GuideCharacter expr={mood} className="w-10 h-11 -mr-2 relative z-10" />
      <svg viewBox="0 0 64 64" className="w-11 h-11" style={{ overflow: "visible" }}>
        <SectionProp id={art} on={on} />
      </svg>
    </span>
  );
}

const TONES = {
  white: "bg-white border-[#E6DFD2] border-b-[#D4C9B4]",
  sky: "bg-[#F4FAFF] border-[#BCE3FF] border-b-[#8CCBFF]",
  matcha: "bg-[#F6FCF0] border-[#C3EFA4] border-b-[#9ED87A]",
  honey: "bg-[#FFFCF0] border-[#FDE08D] border-b-[#F5C84C]",
  peach: "bg-[#FFF7F5] border-[#FFCDC6] border-b-[#F2A99E]",
  taro: "bg-[#FAF5FF] border-[#E3CCFF] border-b-[#CFA8FF]",
} as const;
export type SectionTone = keyof typeof TONES;

function readOpen(key: string | undefined, fallback: boolean): boolean {
  if (!key) return fallback;
  try {
    const v = window.localStorage.getItem(`bd-section:${key}`);
    return v === null ? fallback : v === "1";
  } catch {
    return fallback;
  }
}

export function LumiSection({
  title,
  subtitle,
  art,
  tone = "white",
  summary,
  summaryTone = "neutral",
  defaultOpen = false,
  storeKey,
  openMood = "wow",
  closedMood = "idle",
  badge,
  id,
  children,
  className,
  fixed = false,
}: {
  title: string;
  subtitle?: string;
  art: SectionArtId;
  tone?: SectionTone;
  /** Ringkasan satu baris yang tetap tampil saat kartu tertutup. */
  summary?: React.ReactNode;
  summaryTone?: "neutral" | "good" | "warn" | "bad";
  defaultOpen?: boolean;
  storeKey?: string;
  openMood?: BuddyCheer;
  closedMood?: BuddyCheer;
  /** Angka kecil di pojok (mis. jumlah hal yang menunggu keputusan). */
  badge?: number;
  id?: string;
  children: React.ReactNode;
  className?: string;
  /** V6.1: kartu tetap terbuka (tanpa tombol buka-tutup), dipakai di halaman menu yang hanya berisi satu bagian. */
  fixed?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const bodyId = useId();
  useEffect(() => {
    setOpen(readOpen(storeKey, defaultOpen));
  }, [storeKey, defaultOpen]);
  const toggle = () => {
    soundEffects.tactileClick();
    setOpen((o) => {
      const next = !o;
      if (storeKey) {
        try {
          window.localStorage.setItem(`bd-section:${storeKey}`, next ? "1" : "0");
        } catch {
          /* kenyamanan saja */
        }
      }
      return next;
    });
  };
  const sumCls = {
    neutral: "bg-[#F7F3EB] text-[#3D352E] border-[#E6DFD2]",
    good: "bg-[#EFFBE6] text-[#2E6F00] border-[#C3EFA4]",
    warn: "bg-[#FFFBEB] text-[#8A6A00] border-[#FDE08D]",
    bad: "bg-[#FFF2F0] text-[#B0321F] border-[#FFCDC6]",
  }[summaryTone];

  if (fixed) {
    return (
      <MotionConfig reducedMotion="user">
        <section id={id} className={cn("rounded-3xl border-2 border-b-[5px] min-w-0", TONES[tone], className)}>
          <div className="flex items-center gap-3 p-3 sm:p-4">
            <span className="relative">
              <LumiWithProp art={art} mood={openMood} on />
              {badge !== undefined && badge > 0 && (
                <span className="absolute -top-1.5 -left-1.5 min-w-5 h-5 px-1 rounded-full bg-[#FF4B4B] text-white text-[10px] font-display font-extrabold grid place-items-center border-2 border-white">{badge}</span>
              )}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-display text-base sm:text-lg font-extrabold text-[#3D352E] leading-snug">{title}</span>
              {subtitle && <span className="block text-xs font-bold text-[#7A6E65] leading-snug">{subtitle}</span>}
            </span>
          </div>
          <div className="px-3 sm:px-4 pb-4 pt-1 space-y-4 min-w-0">{children}</div>
        </section>
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <section id={id} className={cn("rounded-3xl border-2 border-b-[5px] min-w-0", TONES[tone], className)}>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={bodyId}
          onClick={toggle}
          className="group w-full flex items-center gap-3 p-3 sm:p-4 text-left cursor-pointer rounded-3xl focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-[#38B6FF]"
        >
          <motion.span whileHover={{ y: -2, rotate: -2 }} className="relative">
            <LumiWithProp art={art} mood={open ? openMood : closedMood} on={open} />
            {badge !== undefined && badge > 0 && (
              <span className="absolute -top-1.5 -left-1.5 min-w-5 h-5 px-1 rounded-full bg-[#FF4B4B] text-white text-[10px] font-display font-extrabold grid place-items-center border-2 border-white">{badge}</span>
            )}
          </motion.span>
          <span className="min-w-0 flex-1">
            <span className="block font-display text-base sm:text-lg font-extrabold text-[#3D352E] leading-snug">{title}</span>
            {subtitle && <span className="block text-xs font-bold text-[#7A6E65] leading-snug">{subtitle}</span>}
            {summary !== undefined && !open && (
              <span className={cn("mt-1.5 inline-flex max-w-full items-center gap-1 px-2 py-0.5 rounded-lg border text-[11px] font-display font-extrabold tabular-nums truncate", sumCls)}>{summary}</span>
            )}
          </span>
          <motion.span animate={{ rotate: open ? 180 : 0 }} className="shrink-0 w-8 h-8 rounded-xl bg-white border-2 border-[#E6DFD2] grid place-items-center group-hover:bg-[#F7F3EB]">
            <GlyphInline name="chevron_down" className="w-4 h-4" />
          </motion.span>
        </button>
        <AnimatePresence initial={false}>
          {open && (
            <motion.div
              id={bodyId}
              key="body"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.25, ease: "easeOut" }}
              className="overflow-hidden"
            >
              <div className="px-3 sm:px-4 pb-4 pt-1 space-y-4 min-w-0">{children}</div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>
    </MotionConfig>
  );
}

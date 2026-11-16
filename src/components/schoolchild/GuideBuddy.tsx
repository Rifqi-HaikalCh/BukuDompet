"use client";

/**
 * Kak Lumi (V6.1): burung hantu kecil pemandu Anak SD saat bermain game dan menulis cerita.
 * Sengaja BUKAN Pet anak, supaya anak tahu "yang ini selalu membantu" walau Pet-nya berganti atau masih telur.
 *
 * - `GuideCharacter`: ilustrasinya saja. `expr` menentukan mata, alis, sayap, dan hiasan; `talking` membuat
 *   paruhnya membuka-menutup selama ia berbicara.
 * - `PlayBuddy`: karakter + balon ucapan. Tiap kali teksnya berganti, Kak Lumi "berbicara" sebentar;
 *   `burstKey` berubah = lompat dan bintang menyembur (jawaban benar, langkah selesai).
 */
import React, { useEffect, useState } from "react";
import { AnimatePresence, MotionConfig, motion, type TargetAndTransition, type Transition } from "framer-motion";
import { cn } from "@/lib/utils";

export const GUIDE_NAME = "Kak Lumi";

/** Suasana Kak Lumi, mengikuti isi ucapannya. */
export type BuddyCheer = "idle" | "yay" | "oops" | "think" | "ask" | "wow" | "sleepy";

const EXPR_LABEL: Record<BuddyCheer, string> = {
  idle: "tersenyum",
  yay: "bersorak gembira",
  oops: "menyemangati",
  think: "sedang berpikir",
  ask: "bertanya",
  wow: "terkagum-kagum",
  sleepy: "mengantuk",
};

const INK = "#3D352E";
const K = {
  body: "#4FC4B0",
  bodyDark: "#34A391",
  bodyLight: "#8FE3CF",
  belly: "#FFF6E0",
  beak: "#FFC800",
  beakDark: "#E5A400",
  cheek: "#FF9FB5",
  scarf: "#FF8B7B",
  scarfDark: "#E06353",
  white: "#FFFEFA",
} as const;
const LINE = { stroke: INK, strokeWidth: 3, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const THIN = { ...LINE, strokeWidth: 2.2 } as const;
const loop = (duration: number, extra: Transition = {}): Transition => ({ duration, repeat: Infinity, ease: "easeInOut", ...extra });
const box = (originX: number, originY: number) => ({ transformBox: "fill-box", originX, originY }) as const;
const SPRING: Transition = { type: "spring", stiffness: 260, damping: 14 };
const STAR = "M0 -7 L2 -2.2 L7.2 -2 L3.2 1.4 L4.6 6.6 L0 3.6 L-4.6 6.6 L-3.2 1.4 L-7.2 -2 L-2 -2.2Z";

/** Sudut sayap kiri/kanan (derajat; positif = sayap kiri terangkat ke luar). */
const WING: Record<BuddyCheer, { l: number | number[]; r: number | number[]; t: Transition }> = {
  idle: { l: [0, 7, 0], r: [0, -7, 0], t: loop(2.4) },
  yay: { l: [120, 145, 120], r: [-120, -145, -120], t: loop(0.5) },
  oops: { l: [18, 26, 18], r: [-18, -26, -18], t: loop(1.2) },
  think: { l: 0, r: -62, t: SPRING },
  ask: { l: [70, 84, 70], r: 0, t: loop(1.1) },
  wow: { l: 58, r: -58, t: SPRING },
  sleepy: { l: 0, r: 0, t: SPRING },
};

const BODY_MOVE: Record<BuddyCheer, { a: TargetAndTransition; t: Transition }> = {
  idle: { a: { y: [0, -3, 0] }, t: loop(2.6) },
  yay: { a: { y: [0, -16, 0, -7, 0], rotate: [0, -6, 6, 0, 0] }, t: { duration: 0.8, ease: "easeOut" } },
  oops: { a: { x: [0, -3, 3, -2, 0] }, t: { duration: 0.6, ease: "easeOut" } },
  think: { a: { rotate: [0, -4, 0, 3, 0] }, t: loop(3.4) },
  ask: { a: { rotate: [0, 7, 7, 0] }, t: loop(2.6) },
  wow: { a: { scale: [1, 1.08, 1] }, t: { duration: 0.5, ease: "easeOut" } },
  sleepy: { a: { rotate: [0, 3, 0], y: [0, 2, 0] }, t: loop(4) },
};

const PUPIL: Record<BuddyCheer, { dx: number; dy: number; r: number }> = {
  idle: { dx: 0, dy: 0, r: 7 },
  yay: { dx: 0, dy: 0, r: 7 },
  oops: { dx: 0, dy: 4, r: 5.6 },
  think: { dx: 4, dy: -5, r: 6.4 },
  ask: { dx: 2, dy: -1, r: 7 },
  wow: { dx: 0, dy: 0, r: 9 },
  sleepy: { dx: 0, dy: 4, r: 6.4 },
};

function Eye({ cx, expr }: { cx: number; expr: BuddyCheer }) {
  const p = PUPIL[expr];
  if (expr === "yay") {
    return (
      <g>
        <circle cx={cx} cy={58} r={16} fill={K.white} {...LINE} />
        <path d={`M${cx - 9} 61 Q${cx} 49 ${cx + 9} 61`} fill="none" {...LINE} strokeWidth={3.6} />
      </g>
    );
  }
  return (
    <g>
      <circle cx={cx} cy={58} r={16} fill={K.white} {...LINE} />
      <motion.g style={box(0.5, 0.5)} animate={{ x: p.dx, y: p.dy }} transition={SPRING}>
        <circle cx={cx} cy={58} r={p.r} fill={INK} />
        <circle cx={cx - p.r * 0.36} cy={58 - p.r * 0.4} r={p.r * 0.32} fill={K.white} />
        {expr === "wow" && <circle cx={cx + 3} cy={61} r={1.6} fill={K.white} />}
      </motion.g>
      {expr === "sleepy" && <path d={`M${cx - 16} 58 A16 16 0 0 1 ${cx + 16} 58Z`} fill={K.bodyDark} {...LINE} />}
    </g>
  );
}

export function GuideCharacter({
  expr = "idle",
  talking = false,
  moveKey = 0,
  className,
}: {
  expr?: BuddyCheer;
  talking?: boolean;
  /** Berubah = gerak sekali-jalan (lompat, geleng) diputar ulang. */
  moveKey?: number;
  className?: string;
}) {
  const wing = WING[expr];
  const move = BODY_MOVE[expr];
  const openEyes = expr !== "yay" && expr !== "sleepy";
  const mouthOpen = expr === "yay" || expr === "wow";
  return (
    <MotionConfig reducedMotion="user">
      <svg viewBox="0 0 120 132" className={className} role="img" aria-label={`${GUIDE_NAME} ${EXPR_LABEL[expr]}`} style={{ overflow: "visible" }}>
        <title>{`${GUIDE_NAME} ${EXPR_LABEL[expr]}`}</title>
        <ellipse cx={60} cy={124} rx={30} ry={5} fill={INK} opacity={0.14} />
        <motion.g key={`${expr}-${moveKey}`} style={box(0.5, 1)} initial={false} animate={move.a} transition={move.t}>
          {/* kaki */}
          <path d="M44 116 q-8 8 2 8 q4 0 6 -6Z M76 116 q8 8 -2 8 q-4 0 -6 -6Z" fill={K.beak} {...THIN} />
          {/* jambul telinga */}
          <path d="M28 40 Q20 16 34 12 Q44 22 46 32Z" fill={K.bodyDark} {...LINE} />
          <path d="M92 40 Q100 16 86 12 Q76 22 74 32Z" fill={K.bodyDark} {...LINE} />
          {/* badan */}
          <path d="M60 22 C92 22 102 48 102 76 C102 104 84 120 60 120 C36 120 18 104 18 76 C18 48 28 22 60 22Z" fill={K.body} {...LINE} />
          <path d="M26 58 Q24 40 38 30" fill="none" stroke={K.bodyLight} strokeWidth={3.4} strokeLinecap="round" opacity={0.8} />
          {/* perut */}
          <path d="M60 78 C78 78 84 92 82 104 C78 114 70 118 60 118 C50 118 42 114 38 104 C36 92 42 78 60 78Z" fill={K.belly} />
          <path d="M50 94 q4 4 8 0 M62 94 q4 4 8 0 M56 104 q4 4 8 0" fill="none" stroke={K.beakDark} strokeWidth={2} strokeLinecap="round" opacity={0.6} />
          {/* syal pemandu + bintang */}
          <path d="M30 80 Q60 94 90 80 L88 88 Q60 102 32 88Z" fill={K.scarf} {...THIN} />
          <path d="M72 91 L80 108 L70 104 L66 93Z" fill={K.scarfDark} {...THIN} />
          <motion.path d={STAR} transform="translate(46 92) scale(0.7)" fill={K.beak} {...THIN} strokeWidth={2.4} />
          {/* sayap */}
          <motion.path d="M24 70 Q6 84 12 108 Q28 102 30 80Z" fill={K.bodyDark} {...LINE} style={box(0.85, 0.04)} animate={{ rotate: wing.l }} transition={wing.t} />
          <motion.path d="M96 70 Q114 84 108 108 Q92 102 90 80Z" fill={K.bodyDark} {...LINE} style={box(0.15, 0.04)} animate={{ rotate: wing.r }} transition={wing.t} />
          {/* pipi */}
          <ellipse cx={27} cy={72} rx={5.4} ry={3.4} fill={K.cheek} opacity={0.85} />
          <ellipse cx={93} cy={72} rx={5.4} ry={3.4} fill={K.cheek} opacity={0.85} />
          {/* mata */}
          {openEyes ? (
            <motion.g style={box(0.5, 0.5)} animate={{ scaleY: [1, 1, 0.08, 1, 1] }} transition={{ duration: 3.8, times: [0, 0.9, 0.94, 0.98, 1], repeat: Infinity }}>
              <Eye cx={43} expr={expr} />
              <Eye cx={77} expr={expr} />
            </motion.g>
          ) : (
            <g>
              <Eye cx={43} expr={expr} />
              <Eye cx={77} expr={expr} />
            </g>
          )}
          {/* alis */}
          {expr === "oops" && <path d="M30 40 L50 35 M90 40 L70 35" fill="none" {...LINE} />}
          {expr === "think" && <path d="M31 38 H51 M68 33 L88 29" fill="none" {...LINE} />}
          {expr === "ask" && <path d="M31 35 L51 33 M69 31 L89 35" fill="none" {...LINE} />}
          {/* paruh */}
          {(talking || mouthOpen) && (
            <motion.path
              d="M54 73 Q60 86 66 73Z"
              fill="#C83E2B"
              {...THIN}
              style={box(0.5, 0)}
              animate={talking ? { scaleY: [0.25, 1, 0.4, 1, 0.25] } : { scaleY: 1 }}
              transition={talking ? { duration: 0.42, repeat: Infinity, ease: "easeInOut" } : SPRING}
            />
          )}
          <path d="M52 68 Q60 62 68 68 L60 77Z" fill={K.beak} {...THIN} />

          {/* hiasan suasana */}
          {expr === "oops" && (
            <motion.path d="M102 34 q-6 9 0 12 q6 -3 0 -12Z" fill="#BDE7FF" {...THIN} animate={{ y: [0, 7, 0], opacity: [1, 0.3, 1] }} transition={loop(1.3)} />
          )}
          {expr === "think" &&
            [0, 1, 2].map((i) => (
              <motion.circle key={i} cx={96 + i * 8} cy={22 - i * 6} r={2.6 + i * 1.2} fill={K.white} {...THIN} animate={{ opacity: [0.2, 1, 0.2], y: [0, -2, 0] }} transition={loop(1.5, { delay: i * 0.25 })} />
            ))}
          {expr === "ask" && (
            <motion.text x={100} y={30} textAnchor="middle" fontSize={26} fontWeight={800} fill={K.scarfDark} stroke={INK} strokeWidth={1} className="font-display" animate={{ y: [0, -4, 0], rotate: [-6, 8, -6] }} transition={loop(1.4)} style={box(0.5, 0.5)}>
              ?
            </motion.text>
          )}
          {expr === "wow" &&
            [
              [14, 26, -30],
              [106, 26, 30],
              [60, 6, 0],
            ].map(([x, y, r], i) => (
              <motion.path key={i} d="M0 -7 V7" transform={`translate(${x} ${y}) rotate(${r})`} stroke={K.beak} strokeWidth={4} strokeLinecap="round" animate={{ opacity: [0.2, 1, 0.2] }} transition={loop(0.9, { delay: i * 0.15 })} />
            ))}
          {expr === "sleepy" &&
            [0, 1].map((i) => (
              <motion.text key={i} x={96 + i * 10} y={30 - i * 12} fontSize={14 + i * 4} fontWeight={800} fill={K.bodyDark} className="font-display" animate={{ opacity: [0, 1, 0], y: [4, -4, -8] }} transition={loop(2.2, { delay: i * 0.6 })}>
                z
              </motion.text>
            ))}
        </motion.g>
      </svg>
    </MotionConfig>
  );
}

const BUBBLE_TONE: Record<BuddyCheer, string> = {
  idle: "bg-white border-[#D4C9B4]",
  yay: "bg-[#EFFBE6] border-[#9ED87A]",
  oops: "bg-[#FFFBEB] border-[#F5C84C]",
  think: "bg-white border-[#D4C9B4]",
  ask: "bg-[#EEF8FF] border-[#9BD3FF]",
  wow: "bg-[#FFF3E0] border-[#FFC27A]",
  sleepy: "bg-[#F4EEFF] border-[#D3B8FF]",
};

/** Lama Kak Lumi "berbicara" setelah teks berganti: makin panjang kalimatnya, makin lama (0,9 s sampai 2,6 s). */
function talkMs(text: React.ReactNode): number {
  const len = typeof text === "string" ? text.length : 40;
  return Math.max(900, Math.min(2600, len * 45));
}

export function PlayBuddy({
  text,
  cheer = "idle",
  burstKey = 0,
  size = "md",
  className,
}: {
  text: React.ReactNode;
  cheer?: BuddyCheer;
  burstKey?: number;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const textKey = typeof text === "string" ? text : `${cheer}-${burstKey}`;
  const [talking, setTalking] = useState(false);
  useEffect(() => {
    setTalking(true);
    const id = window.setTimeout(() => setTalking(false), talkMs(text));
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [textKey]);

  const dim = size === "lg" ? "w-24 h-[6.6rem]" : size === "sm" ? "w-14 h-[3.9rem]" : "w-[4.5rem] h-20";
  return (
    <MotionConfig reducedMotion="user">
      <div className={cn("flex items-end gap-2 min-w-0", className)}>
        <div className={cn("relative shrink-0", dim)}>
          <GuideCharacter expr={cheer} talking={talking} moveKey={burstKey} className="w-full h-full" />
          <AnimatePresence>
            {cheer === "yay" && (
              <motion.svg key={burstKey} viewBox="-40 -40 80 80" className="absolute inset-0 w-full h-full pointer-events-none" style={{ overflow: "visible" }} aria-hidden="true" exit={{ opacity: 0 }}>
                {[0, 1, 2, 3, 4, 5].map((i) => {
                  const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
                  return (
                    <motion.path
                      key={i}
                      d={STAR}
                      fill={i % 2 ? "#FFC800" : "#FF8B7B"}
                      stroke={INK}
                      strokeWidth={1.5}
                      initial={{ x: 0, y: 0, scale: 0, opacity: 1 }}
                      animate={{ x: Math.cos(a) * 38, y: Math.sin(a) * 38, scale: [0, 1.2, 0.6], opacity: [1, 1, 0], rotate: 120 }}
                      transition={{ duration: 0.8, ease: "easeOut" }}
                    />
                  );
                })}
              </motion.svg>
            )}
          </AnimatePresence>
        </div>
        <AnimatePresence mode="wait">
          <motion.div
            key={textKey}
            initial={{ opacity: 0, scale: 0.85, x: -8 }}
            animate={{ opacity: 1, scale: 1, x: 0 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ type: "spring", stiffness: 420, damping: 24 }}
            style={{ transformOrigin: "0% 100%" }}
            className={cn("relative mb-2 min-w-0 flex-1 rounded-2xl rounded-bl-md border-2 border-b-[4px] px-3 py-2 font-display text-sm font-extrabold text-[#3D352E] leading-snug break-words", BUBBLE_TONE[cheer])}
            role="status"
          >
            <span className="block text-[10px] font-extrabold uppercase tracking-wide text-[#1F7A6B] leading-none mb-0.5">{GUIDE_NAME}</span>
            {text}
          </motion.div>
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}

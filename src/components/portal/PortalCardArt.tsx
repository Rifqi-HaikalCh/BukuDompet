"use client";

/**
 * Ilustrasi beranimasi untuk kartu pilihan ruang di Portal (V6).
 *  - Kas       : Dompi si dompet (uangnya mengipas saat kartu disorot); untuk anak SD: buku cerita + pensil menulis.
 *  - Chat      : dua balon obrolan dengan titik mengetik dan hati yang melayang.
 *  - Postingan : tumpukan foto kabar, lonceng notifikasi berayun, bintang berkelip.
 *  - Pet       : bola benang memantul, jejak kaki muncul bergiliran, mangkuk makan.
 *  - Misi      : papan sasaran dengan anak panah yang menancap dan percikan bintang.
 * `active` (kartu disorot / difokuskan) mempercepat dan memperbesar gerak. Mengikuti "kurangi gerak".
 */
import React from "react";
import { MotionConfig, motion, type Transition } from "framer-motion";
import { LeatherWalletIllustration } from "@/components/wallet/MochiCharacters";
import type { SectionId } from "@/lib/nav-sections";

const INK = "#3D352E";
const CREAM = "#FFFDF7";
const LINE = { stroke: INK, strokeWidth: 3, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const THIN = { stroke: INK, strokeWidth: 2, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };

const vb = (x: number, y: number) => ({ transformBox: "view-box", originX: `${x}px`, originY: `${y}px` }) as const;
const loop = (duration: number, delay = 0): Transition => ({ duration, repeat: Infinity, ease: "easeInOut", delay });

const sparkle = (s: number): string =>
  `M0 ${-s} Q${s * 0.18} ${-s * 0.18} ${s} 0 Q${s * 0.18} ${s * 0.18} 0 ${s} Q${-s * 0.18} ${s * 0.18} ${-s} 0 Q${-s * 0.18} ${-s * 0.18} 0 ${-s}Z`;

function Twinkle({ x, y, s = 6, delay = 0, fill = "#FFC800" }: { x: number; y: number; s?: number; delay?: number; fill?: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <motion.path
        style={vb(0, 0)}
        d={sparkle(s)}
        fill={fill}
        stroke={INK}
        strokeWidth={1.4}
        strokeLinejoin="round"
        animate={{ scale: [0.5, 1.15, 0.5], rotate: [0, 45, 90], opacity: [0.5, 1, 0.5] }}
        transition={loop(1.9, delay)}
      />
    </g>
  );
}

const HEART = "M0 6 C-10 -1 -6 -9 0 -4 C6 -9 10 -1 0 6Z";

function Shadow({ cx = 60, rx = 40 }: { cx?: number; rx?: number }) {
  return <ellipse cx={cx} cy={112} rx={rx} ry={5} fill={INK} opacity={0.13} />;
}

/* ───────────────────────── Chat ───────────────────────── */

function ChatArt({ active }: { active: boolean }) {
  const speed = active ? 0.55 : 1;
  return (
    <g>
      <Shadow rx={38} />
      <motion.g animate={{ y: [0, -3, 0], rotate: [-2, 1, -2] }} transition={loop(3.2 * speed)} style={vb(20, 62)}>
        <path d="M22 62 L16 76 L34 64Z" fill="#BDE7FF" {...LINE} />
        <rect x={8} y={16} width={78} height={48} rx={20} fill="#BDE7FF" {...LINE} />
        <path d="M20 30 Q24 24 34 23" fill="none" stroke={CREAM} strokeWidth={4} strokeLinecap="round" opacity={0.9} />
        {[0, 1, 2].map((i) => (
          <motion.circle key={i} cx={31 + i * 16} cy={41} r={5} fill={INK} animate={{ y: [0, -6, 0, 0] }} transition={{ duration: 1.1 * speed, times: [0, 0.3, 0.6, 1], repeat: Infinity, delay: i * 0.16 * speed, ease: "easeInOut" }} />
        ))}
      </motion.g>
      <motion.g animate={active ? { y: [0, -2, 0], scale: [1, 1.1, 1] } : { y: [0, 3, 0], scale: 1 }} transition={loop(active ? 0.8 : 3.6, 0.4)} style={vb(104, 104)}>
        <path d="M98 100 L106 112 L90 102Z" fill="#FFD9D3" {...LINE} />
        <rect x={46} y={64} width={66} height={40} rx={17} fill="#FFD9D3" {...LINE} />
        <g transform="translate(79 84)">
          <motion.path style={vb(0, 0)} d={HEART} fill="#FF6F8A" {...THIN} animate={{ scale: [1.5, 1.85, 1.5] }} transition={loop(0.9 * speed)} />
        </g>
      </motion.g>
      {[0, 1].map((i) => (
        <g key={i} transform={`translate(${102 + i * 10} ${52 - i * 10})`}>
          <motion.path style={vb(0, 0)} d={HEART} fill="#FF8B7B" {...THIN} strokeWidth={1.6} animate={{ y: [8, -18], opacity: [0, 1, 0], scale: [0.5, 1, 0.9] }} transition={{ duration: 2.2 * speed, repeat: Infinity, delay: i * 0.9 * speed, ease: "easeOut" }} />
        </g>
      ))}
    </g>
  );
}

/* ───────────────────────── Postingan ───────────────────────── */

function PostArt({ active }: { active: boolean }) {
  return (
    <g>
      <Shadow rx={40} />
      <motion.g style={vb(56, 104)} animate={{ rotate: active ? 15 : 9 }} transition={{ type: "spring", stiffness: 220, damping: 12 }}>
        <rect x={34} y={30} width={58} height={72} rx={8} fill="#FFF3C4" {...LINE} />
        <rect x={40} y={36} width={46} height={38} rx={5} fill="#FFC800" opacity={0.5} />
      </motion.g>
      <motion.g style={vb(48, 104)} animate={active ? { rotate: -13, y: [0, -3, 0] } : { rotate: -7, y: [0, -2, 0] }} transition={{ rotate: { type: "spring", stiffness: 220, damping: 12 }, y: loop(3) }}>
        <rect x={16} y={28} width={62} height={76} rx={8} fill={CREAM} {...LINE} />
        <rect x={22} y={34} width={50} height={42} rx={5} fill="#BDE7FF" {...THIN} />
        <circle cx={60} cy={45} r={6} fill="#FFD23F" />
        <path d="M22 76 V64 Q34 52 46 64 Q56 56 72 68 V71 Q72 76 67 76Z" fill="#8EDB5A" />
        <path d="M26 86 H60 M26 94 H48" stroke="#D4C9B4" strokeWidth={4} strokeLinecap="round" />
      </motion.g>
      {/* lonceng notifikasi */}
      <motion.g style={vb(94, 16)} animate={{ rotate: active ? [-20, 20, -20] : [-9, 9, -9] }} transition={loop(active ? 0.42 : 1.8)}>
        <path d="M94 16 V22" {...LINE} />
        <path d="M78 52 Q80 46 80 40 Q80 24 94 24 Q108 24 108 40 Q108 46 110 52 Q112 56 106 56 H82 Q76 56 78 52Z" fill="#FFC800" {...LINE} />
        <path d="M86 34 Q87 29 92 28" fill="none" stroke={CREAM} strokeWidth={3} strokeLinecap="round" />
        <circle cx={94} cy={60} r={4.6} fill="#E5A400" {...THIN} />
      </motion.g>
      <motion.circle cx={110} cy={24} r={7} fill="#FF4B4B" {...THIN} style={vb(110, 24)} animate={{ scale: [1, 1.25, 1] }} transition={loop(1)} />
      <Twinkle x={16} y={20} s={7} />
      <Twinkle x={106} y={88} s={5} delay={0.8} fill="#FF8B7B" />
    </g>
  );
}

/* ───────────────────────── Pet ───────────────────────── */

function Paw({ x, y, r = 0, delay, speed }: { x: number; y: number; r?: number; delay: number; speed: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${r})`}>
      <motion.g style={vb(0, 0)} animate={{ opacity: [0, 1, 1, 0], scale: [0.6, 1, 1, 0.9] }} transition={{ duration: 2.8 * speed, times: [0, 0.15, 0.7, 1], repeat: Infinity, delay: delay * speed }}>
        <ellipse cx={0} cy={3} rx={6.4} ry={5.4} fill="#CE82FF" {...THIN} strokeWidth={1.6} />
        {[-7, -2.4, 2.4, 7].map((dx, i) => (
          <ellipse key={dx} cx={dx} cy={i === 0 || i === 3 ? -3.6 : -6.6} rx={2.3} ry={2.8} fill="#CE82FF" {...THIN} strokeWidth={1.4} />
        ))}
      </motion.g>
    </g>
  );
}

function PetArt({ active }: { active: boolean }) {
  const speed = active ? 0.6 : 1;
  const d = 1.3 * speed;
  return (
    <g>
      {/* mangkuk makan */}
      <ellipse cx={34} cy={110} rx={28} ry={4.6} fill={INK} opacity={0.13} />
      <path d="M12 86 H56 L51 106 Q50 110 45 110 H23 Q18 110 17 106Z" fill="#FF8B7B" {...LINE} />
      <ellipse cx={34} cy={86} rx={22} ry={6} fill="#E8B87A" {...LINE} />
      <circle cx={27} cy={84} r={3} fill="#C8935A" />
      <circle cx={37} cy={86.5} r={3} fill="#C8935A" />
      <circle cx={43} cy={83.5} r={2.6} fill="#C8935A" />
      <path d="M20 96 Q22 92 27 92" fill="none" stroke={CREAM} strokeWidth={3} strokeLinecap="round" opacity={0.8} />
      {/* bola benang memantul */}
      <motion.ellipse cx={88} cy={112} rx={18} ry={4.4} fill={INK} style={vb(88, 112)} animate={{ scaleX: [1, 0.55, 1], opacity: [0.16, 0.07, 0.16] }} transition={{ duration: d, repeat: Infinity, ease: "easeInOut" }} />
      <motion.g style={vb(88, 110)} animate={{ y: [0, active ? -44 : -30, 0], scaleX: [1.12, 0.96, 1.12], scaleY: [0.88, 1.04, 0.88], rotate: [0, 180, 360] }} transition={{ duration: d, repeat: Infinity, ease: ["easeOut", "easeIn"], times: [0, 0.5, 1] }}>
        <g>
          <circle cx={88} cy={92} r={18} fill="#E3B6FF" {...LINE} />
          <path d="M73 86 Q88 76 103 88 M71 96 Q88 88 105 98 M80 76 Q92 92 84 109 M96 76 Q104 90 96 108" fill="none" stroke="#A552DB" strokeWidth={2.4} strokeLinecap="round" />
          <path d="M78 82 Q80 78 85 77" fill="none" stroke={CREAM} strokeWidth={3} strokeLinecap="round" />
        </g>
      </motion.g>
      <Paw x={22} y={56} r={-18} delay={0} speed={speed} />
      <Paw x={46} y={38} r={-8} delay={0.5} speed={speed} />
      <Paw x={72} y={24} r={6} delay={1} speed={speed} />
      <g transform="translate(104 30)">
        <motion.path style={vb(0, 0)} d={HEART} fill="#FF6F8A" {...THIN} animate={{ scale: [1.2, 1.6, 1.2], rotate: [-8, 8, -8] }} transition={loop(1.2 * speed)} />
      </g>
    </g>
  );
}

/* ───────────────────────── Misi ───────────────────────── */

function MissionArt({ active }: { active: boolean }) {
  const d = active ? 1.5 : 2.6;
  const hit = [0, 0.22, 0.3, 0.86, 1];
  return (
    <g>
      <Shadow cx={54} rx={36} />
      <path d="M36 92 L26 112 M72 92 L82 112" {...LINE} strokeWidth={4} />
      <motion.g style={vb(54, 108)} animate={{ rotate: [0, 0, -5, 3, 0, 0] }} transition={{ duration: d, times: [0, 0.22, 0.3, 0.42, 0.56, 1], repeat: Infinity, ease: "easeOut" }}>
        <circle cx={54} cy={60} r={40} fill="#FF8B7B" {...LINE} />
        <circle cx={54} cy={60} r={29} fill={CREAM} {...THIN} />
        <circle cx={54} cy={60} r={18} fill="#FF8B7B" {...THIN} />
        <circle cx={54} cy={60} r={8} fill="#FFC800" {...THIN} />
        <path d="M26 44 Q30 32 42 26" fill="none" stroke={CREAM} strokeWidth={4} strokeLinecap="round" opacity={0.8} />
      </motion.g>
      {/* anak panah */}
      <motion.g animate={{ x: [52, 0, 0, 0, 52], y: [-52, 0, 0, 0, -52], opacity: [0, 1, 1, 1, 0] }} transition={{ duration: d, times: hit, repeat: Infinity, ease: "easeIn" }}>
        <path d="M56 58 L96 18" {...LINE} strokeWidth={4} />
        <path d="M54 60 L66 56 L58 48Z" fill="#B9C9D4" {...THIN} />
        <path d="M96 18 L108 16 L102 26 M90 24 L102 22 L96 32" fill="#58CC02" {...THIN} />
      </motion.g>
      {/* percikan saat menancap */}
      {[[-22, -14], [18, -22], [26, 10]].map(([dx, dy], i) => (
        <g key={i} transform="translate(54 60)">
          <motion.path style={vb(0, 0)} d={sparkle(6)} fill="#FFC800" stroke={INK} strokeWidth={1.4} strokeLinejoin="round" animate={{ x: [0, 0, dx, dx], y: [0, 0, dy, dy], scale: [0, 0, 1.2, 0], opacity: [0, 0, 1, 0] }} transition={{ duration: d, times: [0, 0.22, 0.42, 0.62], repeat: Infinity, ease: "easeOut" }} />
        </g>
      ))}
      <motion.g style={vb(100, 96)} animate={{ y: [0, -3, 0], rotate: [-4, 4, -4] }} transition={loop(active ? 0.9 : 2.4)}>
        <rect x={88} y={90} width={26} height={20} rx={4} fill="#58CC02" {...THIN} />
        <rect x={86} y={84} width={30} height={9} rx={3} fill="#8EE04A" {...THIN} />
        <path d="M101 84 V110" stroke="#FFC800" strokeWidth={4} />
        <path d="M101 84 Q92 72 96 80 Q98 84 101 84 Q110 72 106 80 Q104 84 101 84Z" fill="#FFC800" {...THIN} />
      </motion.g>
    </g>
  );
}

/* ───────────────────────── Cerita (anak SD) ───────────────────────── */

function StoryArt({ active }: { active: boolean }) {
  return (
    <g>
      <Shadow rx={46} />
      <motion.g style={vb(60, 106)} animate={{ y: [0, -3, 0], scaleY: [1, 1.02, 1] }} transition={loop(3)}>
        <path d="M60 40 Q36 28 12 36 V98 Q36 90 60 102 Q84 90 108 98 V36 Q84 28 60 40Z" fill={CREAM} {...LINE} />
        <path d="M60 40 V102" {...THIN} />
        <path d="M22 50 Q36 46 50 52 M22 62 Q36 58 50 64 M22 74 Q36 70 50 76" fill="none" stroke="#D4C9B4" strokeWidth={3.4} strokeLinecap="round" />
        <motion.path d="M70 52 Q84 46 98 50 M70 64 Q84 58 98 62 M70 76 Q80 71 90 73" fill="none" stroke="#38B6FF" strokeWidth={3.4} strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: [0, 1, 1, 0] }} transition={{ duration: active ? 1.8 : 3.6, times: [0, 0.6, 0.9, 1], repeat: Infinity, ease: "easeInOut" }} />
        <path d="M12 98 Q36 92 60 104 Q84 92 108 98 V104 Q84 98 60 110 Q36 98 12 104Z" fill="#FF8B7B" {...LINE} />
      </motion.g>
      <motion.g style={vb(92, 70)} animate={{ x: [0, 10, 2, 12, 0], y: [0, 3, 8, 12, 0], rotate: [-4, 6, -4, 6, -4] }} transition={loop(active ? 1.8 : 3.6)}>
        <path d="M92 70 L112 26 L122 30 L102 74Z" fill="#FFC800" {...LINE} />
        <path d="M92 70 L94 84 L102 74Z" fill="#F4D3A3" {...THIN} />
        <path d="M112 26 L116 17 Q122 16 126 21 L122 30Z" fill="#FF8B7B" {...THIN} />
      </motion.g>
      <Twinkle x={18} y={22} s={7} />
      <Twinkle x={70} y={18} s={5} delay={0.7} fill="#CE82FF" />
    </g>
  );
}

export function PortalCardArt({ id, kid = false, active = false, className }: { id: Exclude<SectionId, "portal">; kid?: boolean; active?: boolean; className?: string }) {
  if (id === "kas" && !kid) {
    return (
      <span className={className} aria-hidden="true">
        <LeatherWalletIllustration variant="dompi" ratio={0.8} open={active} label="" />
      </span>
    );
  }
  return (
    <MotionConfig reducedMotion="user">
      <svg viewBox="0 0 120 120" className={className} style={{ overflow: "visible" }} aria-hidden="true" focusable="false">
        {id === "kas" && <StoryArt active={active} />}
        {id === "chat" && <ChatArt active={active} />}
        {id === "postingan" && <PostArt active={active} />}
        {id === "pet" && <PetArt active={active} />}
        {id === "misi" && <MissionArt active={active} />}
      </svg>
    </MotionConfig>
  );
}

"use client";

/**
 * Keluarga karakter "Mochi" (V6) — maskot gembul yang hidup untuk celengan dan dompet.
 *
 *   Celengan : Pipo (babi) · Rubi (rubah) · Miko (kucing belang) · Uci (kelinci) · Kero (katak) · Cici (anak ayam)
 *   Dompet   : Dompi (kulit terakota / zaitun / madu / kopi) · Kiko (dompet koin kiss-lock) · Pundi (kantong serut)
 *
 * Semua karakter berbagi bahasa gerak yang sama:
 *   - diam    : bernapas (squash & stretch halus), berkedip tiap 3,5 detik, telinga/ekor bergoyang pelan;
 *   - disentuh: (hover di desktop, tap di layar sentuh) koin melompat & masuk celah, badan memipih lalu
 *               melompat, mata jadi "^ ^", isi dompet mengipas, koin di samping melompat bergiliran,
 *               lalu muncul kilau, hati, dan "Rp" yang melayang.
 * Tumpukan koin di samping karakter menunjukkan seberapa penuh isinya (0–4 keping).
 * Semua gerak mengikuti preferensi "kurangi gerak" lewat MotionConfig.
 *
 * Catatan teknis: bagian yang berputar/menskala memakai <Pivot> (titik tumpu eksplisit di koordinat viewBox)
 * supaya titik asal transformasi tidak bergeser saat isi grup ikut bergerak.
 */
import React, { useCallback, useEffect, useId, useRef, useState } from "react";
import { MotionConfig, motion, type TargetAndTransition, type Transition } from "framer-motion";

const INK = "#3D352E";
const CREAM = "#FFFDF9";
const GOLD = "#F4B942";
const GOLD_DARK = "#D99B26";
const GOLD_SOFT = "#FCE29C";
const BLUSH = "#E57A84";
const LINE = { stroke: INK, strokeWidth: 2.6, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const THIN = { stroke: INK, strokeWidth: 1.8, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
/**
 * Titik asal transformasi = titik (0,0) koordinat lokal. Harus lewat `originX/originY`: Framer Motion menimpa
 * `transformOrigin` biasa dengan "50% 50%" pada elemen SVG.
 */
const ORIGIN0 = { transformBox: "view-box", originX: 0, originY: 0 } as const;
/** Lama satu rangkaian animasi "disentuh" (ms). */
const BURST_MS = 1500;

export type MochiMood = "happy" | "excited" | "sleepy" | "rich" | "worried" | "empty";

const loop = (duration: number, delay = 0): Transition => ({ duration, repeat: Infinity, ease: "easeInOut", delay });
const once = (duration: number, times?: number[], delay = 0): Transition => ({ duration, times, ease: "easeInOut", delay });

/* ───────────────────────── alat bantu ───────────────────────── */

/** Grup yang berputar/menskala terhadap titik (x, y) di koordinat viewBox. */
function Pivot({
  x,
  y,
  animate,
  initial = false,
  children,
}: {
  x: number;
  y: number;
  animate?: TargetAndTransition;
  initial?: TargetAndTransition | false;
  children: React.ReactNode;
}) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <motion.g style={ORIGIN0} initial={initial} animate={animate}>
        <g transform={`translate(${-x} ${-y})`}>{children}</g>
      </motion.g>
    </g>
  );
}

function Mirror({ children }: { children: React.ReactNode }) {
  return <g transform="translate(160 0) scale(-1 1)">{children}</g>;
}

/** Putar rangkaian "disentuh": hover/tap dari pengguna, atau pemicu dari luar (`trigger` berubah). */
function useBurst(animated: boolean, trigger: number, onInteract?: () => void) {
  const [play, setPlay] = useState(0);
  const [playing, setPlaying] = useState(false);
  const busy = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const start = useCallback(
    (fromUser: boolean) => {
      if (!animated || busy.current) return;
      busy.current = true;
      setPlay((k) => k + 1);
      setPlaying(true);
      if (fromUser) onInteract?.();
      timer.current = setTimeout(() => {
        busy.current = false;
        setPlaying(false);
      }, BURST_MS);
    },
    [animated, onInteract]
  );
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
      busy.current = false;
    },
    []
  );
  useEffect(() => {
    if (trigger > 0) start(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trigger]);
  return { play, playing, start };
}

const sparklePath = (s: number): string =>
  `M0 ${-s} Q${s * 0.18} ${-s * 0.18} ${s} 0 Q${s * 0.18} ${s * 0.18} 0 ${s} Q${-s * 0.18} ${s * 0.18} ${-s} 0 Q${-s * 0.18} ${-s * 0.18} 0 ${-s}Z`;

const starPoints = (R: number): string =>
  Array.from({ length: 10 }, (_, i) => {
    const r = i % 2 === 0 ? R : R * 0.48;
    const a = (Math.PI / 5) * i - Math.PI / 2;
    return `${(r * Math.cos(a)).toFixed(2)},${(r * Math.sin(a)).toFixed(2)}`;
  }).join(" ");

/* ───────────────────────── partikel ───────────────────────── */

function Twinkle({ x, y, s = 5, delay = 0, repeat = false }: { x: number; y: number; s?: number; delay?: number; repeat?: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <motion.path
        style={ORIGIN0}
        d={sparklePath(s)}
        fill={GOLD}
        stroke={INK}
        strokeWidth={1.2}
        strokeLinejoin="round"
        initial={{ scale: 0, opacity: 0, rotate: 0 }}
        animate={{ scale: [0, 1.25, 0.9, 0], opacity: [0, 1, 1, 0], rotate: [0, 20, 40, 60] }}
        transition={repeat ? { duration: 2, repeat: Infinity, delay, ease: "easeInOut" } : { duration: 0.9, delay, ease: "easeOut" }}
      />
    </g>
  );
}

function FloatUp({ x, y, delay = 0, rise = 22, children }: { x: number; y: number; delay?: number; rise?: number; children: React.ReactNode }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <motion.g
        style={ORIGIN0}
        initial={{ y: 0, opacity: 0, scale: 0.5 }}
        animate={{ y: [0, -rise * 0.5, -rise], opacity: [0, 1, 0], scale: [0.5, 1.15, 1] }}
        transition={{ duration: 1.05, delay, ease: "easeOut" }}
      >
        {children}
      </motion.g>
    </g>
  );
}

const Heart = () => <path d="M0 4 C-7 -1 -4 -6.4 0 -2.6 C4 -6.4 7 -1 0 4Z" fill={BLUSH} stroke={INK} strokeWidth={1.3} strokeLinejoin="round" />;

const RpMark = () => (
  <text textAnchor="middle" fontSize={12} fontWeight={800} fill={GOLD_DARK} stroke={CREAM} strokeWidth={2.4} paintOrder="stroke" className="font-display">
    Rp
  </text>
);

function Zzz({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {[0, 1].map((i) => (
        <motion.path
          key={i}
          style={ORIGIN0}
          d={i === 0 ? "M0 0 h6 l-6 7 h6" : "M9 -10 h4.4 l-4.4 5 h4.4"}
          fill="none"
          stroke={INK}
          strokeWidth={1.8}
          strokeLinecap="round"
          strokeLinejoin="round"
          animate={{ opacity: [0, 1, 0], y: [2, -4, -8] }}
          transition={{ duration: 2.6, repeat: Infinity, delay: i * 0.7 }}
        />
      ))}
    </g>
  );
}

/* ───────────────────────── koin ───────────────────────── */

function CoinFace({ r = 10 }: { r?: number }) {
  return (
    <g>
      <circle r={r} fill={GOLD} stroke={INK} strokeWidth={2.2} />
      <circle r={r * 0.6} fill={GOLD_SOFT} stroke={GOLD_DARK} strokeWidth={1.4} />
      <path d={`M${-r * 0.5} ${-r * 0.25} Q${-r * 0.4} ${-r * 0.6} ${-r * 0.05} ${-r * 0.68}`} fill="none" stroke={CREAM} strokeWidth={1.6} strokeLinecap="round" />
    </g>
  );
}

/** Berapa keping koin di tumpukan samping untuk isi `p` (0..1). */
export const coinCountFor = (p: number): number => (p <= 0 ? 0 : Math.min(4, 1 + Math.floor(p * 3.01)));

/** Tumpukan koin tampak samping; tiap keping melompat bergiliran saat `playing`. */
function CoinStack({ x, baseY, n, playing, live }: { x: number; baseY: number; n: number; playing: boolean; live: boolean }) {
  return (
    <g>
      {Array.from({ length: n }, (_, i) => {
        const y = baseY - i * 6;
        const dx = i % 2 === 0 ? 0 : 1.6;
        return (
          <motion.g
            key={i}
            initial={false}
            animate={
              playing
                ? { y: [0, -9 - i * 3, 0, -3, 0], transition: { duration: 0.6, delay: 0.5 + i * 0.09, ease: "easeOut" } }
                : live
                  ? { y: 0, transition: { duration: 0.2 } }
                  : undefined
            }
          >
            <path d={`M${x - 12 + dx} ${y} v5 a12 4.6 0 0 0 24 0 v-5Z`} fill={GOLD_DARK} {...THIN} />
            <ellipse cx={x + dx} cy={y} rx={12} ry={4.6} fill={GOLD} {...THIN} />
            <ellipse cx={x + dx} cy={y} rx={7} ry={2.3} fill="none" stroke={GOLD_DARK} strokeWidth={1.1} />
            <path d={`M${x - 8 + dx} ${y - 1.2} q3 -1.8 6 -1.8`} fill="none" stroke={CREAM} strokeWidth={1.3} strokeLinecap="round" />
          </motion.g>
        );
      })}
    </g>
  );
}

/** Koin yang mengintip dari mulut dompet koin / kantong; melompat keluar saat `playing`. */
function PeekCoins({ spots, p, playing, live }: { spots: readonly (readonly [number, number])[]; p: number; playing: boolean; live: boolean }) {
  if (p <= 0) return null;
  const sink = (1 - p) * 9;
  const shown = p < 0.34 ? 1 : p < 0.67 ? 2 : spots.length;
  return (
    <g>
      {spots.slice(0, shown).map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y + sink})`}>
          <motion.g
            style={ORIGIN0}
            initial={false}
            animate={
              playing
                ? { y: [0, -26 - i * 5, 0, -5, 0], rotate: [0, i % 2 ? -160 : 160, i % 2 ? -360 : 360, i % 2 ? -360 : 360, i % 2 ? -360 : 360], transition: { duration: 0.85, delay: 0.3 + i * 0.1, ease: "easeOut" } }
                : live
                  ? { y: [0, -1.2, 0], rotate: 0, transition: loop(3, i * 0.3) }
                  : undefined
            }
          >
            <CoinFace r={9} />
          </motion.g>
        </g>
      ))}
    </g>
  );
}

/* ───────────────────────── wajah ───────────────────────── */

type EyeMode = "open" | "arc" | "closed" | "star" | "worry" | "dizzy";

function eyeModeOf(mood: MochiMood, active: boolean): EyeMode {
  if (mood === "rich") return "star";
  if (active || mood === "excited") return "arc";
  if (mood === "sleepy") return "closed";
  if (mood === "worried") return "worry";
  if (mood === "empty") return "dizzy";
  return "open";
}

function Eye({ x, y, mode, s = 1, side, live, delay = 0 }: { x: number; y: number; mode: EyeMode; s?: number; side: -1 | 1; live: boolean; delay?: number }) {
  if (mode === "arc") return <path d={`M${x - 6.5 * s} ${y + 2.5 * s} Q${x} ${y - 8 * s} ${x + 6.5 * s} ${y + 2.5 * s}`} fill="none" {...LINE} strokeWidth={3} />;
  if (mode === "closed") return <path d={`M${x - 6 * s} ${y} Q${x} ${y + 5.5 * s} ${x + 6 * s} ${y}`} fill="none" {...LINE} strokeWidth={2.8} />;
  if (mode === "dizzy")
    return <path d={`M${x - 4.5 * s} ${y - 4.5 * s} L${x + 4.5 * s} ${y + 4.5 * s} M${x + 4.5 * s} ${y - 4.5 * s} L${x - 4.5 * s} ${y + 4.5 * s}`} fill="none" {...LINE} strokeWidth={2.8} />;
  if (mode === "star")
    return (
      <g transform={`translate(${x} ${y})`}>
        <motion.g style={ORIGIN0} animate={live ? { scale: [1, 1.14, 1], rotate: [0, 8, 0], transition: loop(1.8, delay) } : undefined}>
          <polygon points={starPoints(8.4 * s)} fill={GOLD} stroke={INK} strokeWidth={1.8} strokeLinejoin="round" />
          <circle cx={-2 * s} cy={-2.2 * s} r={1.5 * s} fill="#fff" />
        </motion.g>
      </g>
    );
  const k = mode === "worry" ? 0.84 * s : s;
  return (
    <g>
      {mode === "worry" && <path d={`M${x + side * 6.5} ${y - 10.5} L${x - side * 4.5} ${y - 13.5}`} fill="none" {...LINE} strokeWidth={2.2} />}
      <g transform={`translate(${x} ${y})`}>
        <motion.g style={ORIGIN0} animate={live ? { scaleY: [1, 1, 0.1, 1], transition: { duration: 3.5, repeat: Infinity, times: [0, 0.93, 0.965, 1], delay } } : undefined}>
          <ellipse rx={6.2 * k} ry={7.4 * k} fill={INK} />
          <ellipse cx={-1.9 * k} cy={-2.7 * k} rx={2.4 * k} ry={2.8 * k} fill="#fff" />
          <circle cx={2.3 * k} cy={2.7 * k} r={1.2 * k} fill="#fff" opacity={0.9} />
        </motion.g>
      </g>
    </g>
  );
}

function Cheek({ x, y, color = BLUSH }: { x: number; y: number; color?: string }) {
  return (
    <g>
      <ellipse cx={x} cy={y} rx={7} ry={4.2} fill={color} opacity={0.5} />
      <path d={`M${x - 3} ${y - 1} l1.3 2 M${x} ${y - 1} l1.3 2 M${x + 3} ${y - 1} l1.3 2`} stroke={color} strokeWidth={1.1} strokeLinecap="round" fill="none" />
    </g>
  );
}

function Mouth({ x, y, mood, active, w = 1, kind = "smile" }: { x: number; y: number; mood: MochiMood; active: boolean; w?: number; kind?: "smile" | "w" }) {
  const open = active || mood === "excited" || mood === "rich";
  if (kind === "w") {
    return (
      <g>
        {open && <path d={`M${x - 3.8} ${y + 3} Q${x} ${y + 12.5} ${x + 3.8} ${y + 3}Z`} fill={BLUSH} {...THIN} />}
        <path d={`M${x} ${y - 3} V${y} M${x} ${y} Q${x - 4} ${y + 5} ${x - 8.5} ${y + 1.5} M${x} ${y} Q${x + 4} ${y + 5} ${x + 8.5} ${y + 1.5}`} fill="none" {...LINE} strokeWidth={2.2} />
      </g>
    );
  }
  if (open)
    return (
      <g>
        <path d={`M${x - 6.5 * w} ${y - 1} Q${x} ${y + 12} ${x + 6.5 * w} ${y - 1}Z`} fill="#8A3F3F" stroke={INK} strokeWidth={2.2} strokeLinejoin="round" />
        <path d={`M${x - 3 * w} ${y + 4.8} Q${x} ${y + 2.8} ${x + 3 * w} ${y + 4.8} Q${x} ${y + 8.2} ${x - 3 * w} ${y + 4.8}Z`} fill="#F4ACB7" />
      </g>
    );
  if (mood === "sleepy") return <path d={`M${x - 3} ${y + 1.5} h6`} fill="none" {...LINE} strokeWidth={2.4} />;
  if (mood === "worried") return <path d={`M${x - 6} ${y + 3} q3 -4.5 6 0 t6 0`} fill="none" {...LINE} strokeWidth={2.4} />;
  if (mood === "empty") return <ellipse cx={x} cy={y + 3} rx={3.4} ry={4} fill="#8A3F3F" stroke={INK} strokeWidth={2} />;
  return <path d={`M${x - 5 * w} ${y} Q${x} ${y + 4.5 + w} ${x + 5 * w} ${y}`} fill="none" {...LINE} strokeWidth={2.6} />;
}

function SweatDrop({ x, y }: { x: number; y: number }) {
  return (
    <motion.path
      d={`M${x} ${y} q4.5 7.5 0 10.5 q-4.5 -3 0 -10.5z`}
      fill="#BFE3F2"
      stroke={INK}
      strokeWidth={1.5}
      strokeLinejoin="round"
      animate={{ y: [0, 6, 0], opacity: [1, 0.35, 1] }}
      transition={{ duration: 1.6, repeat: Infinity }}
    />
  );
}

function Padlock({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M-4.6 -2 v-4.4 a4.6 4.6 0 0 1 9.2 0 v4.4" fill="none" stroke={INK} strokeWidth={5.2} strokeLinecap="round" />
      <path d="M-4.6 -2 v-4.4 a4.6 4.6 0 0 1 9.2 0 v4.4" fill="none" stroke="#E6D9C5" strokeWidth={2} strokeLinecap="round" />
      <rect x={-8.5} y={-3} width={17} height={13} rx={4} fill={GOLD} {...LINE} strokeWidth={2.2} />
      <circle cy={2.4} r={1.9} fill={INK} />
      <path d="M0 3 v3.4" stroke={INK} strokeWidth={1.8} strokeLinecap="round" />
    </g>
  );
}

/* ═══════════════════════════════════════════════════════════════
 *  CELENGAN MOCHI
 * ═══════════════════════════════════════════════════════════════ */

export type MochiPiggyId = "pipo" | "rubi" | "miko" | "uci" | "kero" | "cici";

interface MochiPalette {
  body: string;
  light: string;
  dark: string;
  belly: string;
  /** Titik tengah wajah (wajah 3/4 sedikit menoleh ke kiri). */
  fx: number;
}

const MOCHI: Record<MochiPiggyId, MochiPalette> = {
  pipo: { body: "#F4ACB7", light: "#FFCAD4", dark: "#E58C9B", belly: "#FFE5EC", fx: 73 },
  rubi: { body: "#E07A5F", light: "#F09A7E", dark: "#C86D51", belly: "#FBF7F0", fx: 73 },
  miko: { body: "#FBF7F0", light: "#FFFDF9", dark: "#E6D9C5", belly: "#FFFDF9", fx: 73 },
  uci: { body: "#FFE5EC", light: "#FFF6F8", dark: "#F4C3CF", belly: "#FFFDF9", fx: 73 },
  kero: { body: "#74B484", light: "#9CCFA6", dark: "#529463", belly: "#DDEFD9", fx: 80 },
  cici: { body: "#F4B942", light: "#FCE29C", dark: "#D99B26", belly: "#FFF3CF", fx: 73 },
};

export const isMochiPiggy = (id: string | undefined): id is MochiPiggyId => Boolean(id && id in MOCHI);

const MOCHI_BODY = "M80 46 C113 46 138 65 138 95 C138 121 114 133 80 133 C46 133 22 121 22 95 C22 65 47 46 80 46Z";

const flapAnim = (live: boolean, playing: boolean, delay = 0): TargetAndTransition | undefined =>
  playing ? { rotate: [0, -16, 9, -12, 5, 0], transition: once(0.9, undefined, 0.72) } : live ? { rotate: [0, -3.5, 0], transition: loop(3.2, delay) } : undefined;

const wagAnim = (live: boolean, playing: boolean): TargetAndTransition | undefined =>
  playing ? { rotate: [0, 16, -12, 16, -12, 10, 0], transition: once(0.9, undefined, 0.72) } : live ? { rotate: [0, 5, 0], transition: loop(2.4) } : undefined;

/** Bagian di belakang badan: telinga, ekor, jambul. */
function MochiBack({ id, pal, live, playing }: { id: MochiPiggyId; pal: MochiPalette; live: boolean; playing: boolean }) {
  const ear = flapAnim(live, playing);
  const ear2 = flapAnim(live, playing, 0.4);
  const tail = wagAnim(live, playing);
  switch (id) {
    case "pipo": {
      const art = (
        <>
          <path d="M38 64 C27 46 33 29 50 32 C62 35 67 50 62 63Z" fill={pal.dark} {...LINE} />
          <path d="M43.5 58 C38 47 41 38.5 50 39.5 C57 41 59.5 49 57.5 57Z" fill="#FFE5EC" />
        </>
      );
      return (
        <g>
          <Pivot x={134} y={100} animate={tail}>
            <path d="M133 100 C148 102 154 89 146 83 C139 79 135 87 141 89" fill="none" stroke={INK} strokeWidth={7.4} strokeLinecap="round" />
            <path d="M133 100 C148 102 154 89 146 83 C139 79 135 87 141 89" fill="none" stroke={pal.body} strokeWidth={2.8} strokeLinecap="round" />
          </Pivot>
          <Pivot x={50} y={62} animate={ear}>{art}</Pivot>
          <Mirror>
            <Pivot x={50} y={62} animate={ear2}>{art}</Pivot>
          </Mirror>
        </g>
      );
    }
    case "rubi": {
      const art = (
        <>
          <path d="M33 68 L28 23 Q28 17 33.5 19.5 L67 45Z" fill={pal.body} {...LINE} />
          <path d="M29.4 35 L28 23 Q28 17 33.5 19.5 L42.5 26.5Z" fill="#7A4638" {...THIN} />
          <path d="M39.5 57 L37 34 L56 48Z" fill="#FBF7F0" />
        </>
      );
      return (
        <g>
          <Pivot x={130} y={108} animate={tail}>
            <path d="M124 100 C136 98 140 86 141 76 C143 64 154 64 157 78 C162 100 148 120 127 114Z" fill={pal.body} {...LINE} />
            <path d="M141 76 C143 64 154 64 157 78 C157.6 81 157.8 84 157.6 87 C151 88 144 84 141 76Z" fill="#FBF7F0" {...THIN} />
          </Pivot>
          <Pivot x={48} y={58} animate={ear}>{art}</Pivot>
          <Mirror>
            <Pivot x={48} y={58} animate={ear2}>{art}</Pivot>
          </Mirror>
        </g>
      );
    }
    case "miko": {
      const earArt = (fill: string) => (
        <>
          <path d="M35 70 L33 31 Q33 25.5 38 28 L67 49Z" fill={fill} {...LINE} />
          <path d="M41.5 60 L40.5 39 L56.5 51Z" fill="#FFCAD4" />
        </>
      );
      return (
        <g>
          <Pivot x={132} y={112} animate={tail}>
            <path d="M130 112 C154 117 159 91 148 74" fill="none" stroke={INK} strokeWidth={10} strokeLinecap="round" />
            <path d="M130 112 C154 117 159 91 148 74" fill="none" stroke="#F4A261" strokeWidth={5.2} strokeLinecap="round" />
            <path d="M152.4 96 l-5.4 -1 M152 86 l-5 .6" stroke="#C86D51" strokeWidth={2} strokeLinecap="round" />
          </Pivot>
          <Pivot x={48} y={60} animate={ear}>{earArt("#F4A261")}</Pivot>
          <Mirror>
            <Pivot x={48} y={60} animate={ear2}>{earArt(pal.body)}</Pivot>
          </Mirror>
        </g>
      );
    }
    case "uci": {
      const art = (
        <>
          <ellipse cx={56} cy={29} rx={11.5} ry={28} fill={pal.body} {...LINE} />
          <ellipse cx={56} cy={31} rx={5.6} ry={19.5} fill="#F4ACB7" />
        </>
      );
      return (
        <g>
          <Pivot x={136} y={110} animate={tail}>
            <circle cx={137} cy={110} r={9.5} fill={CREAM} {...LINE} />
            <path d="M132 106 q3 -3.5 6 -1 M134.5 112.5 q3 -3 6 0" stroke="#E6D9C5" strokeWidth={1.6} fill="none" strokeLinecap="round" />
          </Pivot>
          <g transform="rotate(-9 56 56)">
            <Pivot x={56} y={56} animate={ear}>{art}</Pivot>
          </g>
          <Mirror>
            <g transform="rotate(-13 56 56)">
              <Pivot x={56} y={56} animate={ear2}>{art}</Pivot>
            </g>
          </Mirror>
        </g>
      );
    }
    case "kero":
      return (
        <g>
          <circle cx={50} cy={57} r={15.5} fill={pal.body} {...LINE} />
          <circle cx={110} cy={57} r={15.5} fill={pal.body} {...LINE} />
        </g>
      );
    default:
      return (
        <g>
          <Pivot x={134} y={104} animate={tail}>
            <path d="M130 98 C144 90 152 95 149 102 C156 105 153 113 145 111 C140 114 133 110 130 105Z" fill={pal.dark} {...LINE} />
          </Pivot>
          <Pivot x={53} y={51} animate={ear}>
            <path d="M51 52 C42 43 45 33 52 32 C55.5 38 55.5 45 53.5 52Z" fill={pal.light} {...LINE} strokeWidth={2.2} />
            <path d="M54 51 C53 39 59 30.5 65.5 32.5 C65.5 40.5 61.5 46.5 56.5 51.5Z" fill={pal.light} {...LINE} strokeWidth={2.2} />
          </Pivot>
        </g>
      );
  }
}

/** Corak di atas badan (terpotong mengikuti bentuk badan): topeng rubah, belang kucing, perut. */
function MochiMarks({ id, pal }: { id: MochiPiggyId; pal: MochiPalette }) {
  switch (id) {
    case "rubi":
      return <path d="M14 106 C34 90 60 94 73 106 C86 94 112 90 146 106 V142 H14Z" fill={pal.belly} />;
    case "miko":
      return (
        <g>
          <path d="M14 40 H77 C77 60 61 77 35 79 C26 79 19 77 14 74Z" fill="#F4A261" />
          <path d="M111 142 C109 122 122 108 146 105 V142Z" fill="#C86D51" />
          <ellipse cx={pal.fx + 2} cy={116} rx={28} ry={13} fill={pal.belly} opacity={0.7} />
        </g>
      );
    case "kero":
      return <ellipse cx={80} cy={116} rx={36} ry={16} fill={pal.belly} opacity={0.75} />;
    default:
      return <ellipse cx={pal.fx + 2} cy={116} rx={29} ry={13.5} fill={pal.belly} opacity={0.55} />;
  }
}

/** Moncong / hidung / paruh dan mulut tiap karakter. */
function MochiMuzzle({ id, pal, mood, active, live }: { id: MochiPiggyId; pal: MochiPalette; mood: MochiMood; active: boolean; live: boolean }) {
  const fx = pal.fx;
  switch (id) {
    case "pipo":
      return (
        <g>
          <Mouth x={fx} y={113.5} mood={mood} active={active} />
          <ellipse cx={fx} cy={100} rx={15} ry={10.5} fill="#EE98A6" {...LINE} strokeWidth={2.4} />
          <ellipse cx={fx - 2} cy={95.2} rx={8} ry={2.4} fill="#fff" opacity={0.4} />
          {[-5.2, 5.2].map((dx) => (
            <g key={dx} transform={`translate(${fx + dx} 101)`}>
              <motion.ellipse style={ORIGIN0} rx={2.3} ry={3.3} fill={INK} animate={live ? { scale: [1, 1.2, 1], transition: loop(3.2) } : undefined} />
            </g>
          ))}
        </g>
      );
    case "rubi":
      return (
        <g>
          <Mouth x={fx} y={110} mood={mood} active={active} kind="w" />
          <path d={`M${fx - 5} 101 Q${fx} 98.6 ${fx + 5} 101 Q${fx + 4.2} 106.4 ${fx} 107.6 Q${fx - 4.2} 106.4 ${fx - 5} 101Z`} fill={INK} />
          <path d={`M${fx - 2.4} 101.6 q2 -1.2 4 -.4`} stroke="#fff" strokeWidth={1.2} strokeLinecap="round" fill="none" opacity={0.7} />
        </g>
      );
    case "miko":
      return (
        <g>
          <Mouth x={fx} y={106} mood={mood} active={active} kind="w" />
          <path d={`M${fx - 4} 99 H${fx + 4} L${fx} 104Z`} fill="#F4ACB7" {...THIN} strokeWidth={1.6} />
          <path d={`M${fx - 44} 97 L${fx - 30} 100 M${fx - 44} 106 L${fx - 30} 105 M${fx + 44} 97 L${fx + 30} 100 M${fx + 44} 106 L${fx + 30} 105`} stroke={INK} strokeWidth={1.8} strokeLinecap="round" fill="none" />
        </g>
      );
    case "uci":
      return (
        <g>
          {!active && mood !== "excited" && mood !== "rich" && (
            <g>
              <rect x={fx - 4.4} y={107.6} width={4.4} height={6} rx={1.4} fill="#fff" {...THIN} strokeWidth={1.5} />
              <rect x={fx} y={107.6} width={4.4} height={6} rx={1.4} fill="#fff" {...THIN} strokeWidth={1.5} />
            </g>
          )}
          <Mouth x={fx} y={105} mood={mood} active={active} kind="w" />
          <ellipse cx={fx} cy={99.6} rx={4.4} ry={3.2} fill="#F4ACB7" {...THIN} strokeWidth={1.6} />
        </g>
      );
    case "kero":
      return (
        <g>
          <Mouth x={fx} y={100} mood={mood} active={active} w={3.4} />
          <circle cx={fx - 4.6} cy={90} r={1.5} fill={INK} opacity={0.55} />
          <circle cx={fx + 4.6} cy={90} r={1.5} fill={INK} opacity={0.55} />
        </g>
      );
    default: {
      const open = active || mood === "excited" || mood === "rich";
      return (
        <g>
          <path d={`M${fx - 6.5} 102 Q${fx} ${open ? 115 : 109} ${fx + 6.5} 102Z`} fill="#E07A5F" {...THIN} />
          <path d={`M${fx - 9} 101.5 Q${fx} 92.5 ${fx + 9} 101.5 Q${fx} 105.5 ${fx - 9} 101.5Z`} fill="#F4A261" {...LINE} strokeWidth={2.2} />
        </g>
      );
    }
  }
}

export interface PiggyBankIllustrationProps {
  /** Karakter celengan. Default "pipo". */
  variant?: MochiPiggyId;
  /** Lebar dalam px. Kosong = mengikuti lebar wadah. */
  size?: number;
  className?: string;
  /** Matikan untuk gambar diam (tanpa napas, kedip, maupun reaksi sentuh). Default true. */
  animated?: boolean;
  /** Paksa suasana hati; kosong = dihitung dari `pct`. */
  mood?: MochiMood;
  /** Dipanggil saat pengguna menyentuh / mengarahkan kursor dan animasi mulai. */
  onInteract?: () => void;
  /** Terisi 0..100. Default 60. */
  pct?: number;
  /** Menjadi true saat ada setoran: memicu koin masuk celah. */
  shaking?: boolean;
  label?: string;
}

export function PiggyBankIllustration({ variant = "pipo", size, className, animated = true, mood: moodProp, onInteract, pct = 60, shaking = false, label }: PiggyBankIllustrationProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const id: MochiPiggyId = isMochiPiggy(variant) ? variant : "pipo";
  const pal = MOCHI[id];
  const p = Math.max(0, Math.min(100, pct));
  const mood: MochiMood = moodProp ?? (p <= 0 ? "sleepy" : p >= 100 ? "rich" : "happy");
  const [shakeCount, setShakeCount] = useState(0);
  useEffect(() => {
    if (shaking) setShakeCount((k) => k + 1);
  }, [shaking]);
  const { play, playing, start } = useBurst(animated, shakeCount, onInteract);
  const live = animated;
  const eyeMode = eyeModeOf(mood, playing);
  const fx = pal.fx;
  const frog = id === "kero";
  const chick = id === "cici";
  const eyeY = frog ? 57 : 83;
  const eyeDx = frog ? 30 : 21;
  const eyeS = frog ? 0.74 : chick ? 0.92 : 1;
  const text = label ?? `Celengan terisi ${Math.round(p)} persen${p >= 100 ? ", sudah penuh" : ""}`;

  const bodyAnim: TargetAndTransition | undefined = playing
    ? {
        scaleX: [1, 1, 1.1, 0.94, 1.03, 1],
        scaleY: [1, 1, 0.86, 1.08, 0.97, 1],
        y: [0, 0, 1, -11, 0, 0],
        transition: once(BURST_MS / 1000, [0, 0.44, 0.54, 0.68, 0.86, 1]),
      }
    : live
      ? { scaleX: [1, 1.02, 1], scaleY: [1, 0.98, 1], y: 0, transition: loop(3.2) }
      : undefined;
  const shadowAnim: TargetAndTransition | undefined = playing
    ? { scaleX: [1, 1, 1.08, 0.78, 1.03, 1], opacity: [0.16, 0.16, 0.18, 0.09, 0.16, 0.16], transition: once(BURST_MS / 1000, [0, 0.44, 0.54, 0.68, 0.86, 1]) }
    : live
      ? { scaleX: [1, 1.02, 1], opacity: 0.16, transition: loop(3.2) }
      : undefined;
  const coinAnim: TargetAndTransition | undefined = playing
    ? {
        y: [0, -42, 30, 30, -20, 0],
        opacity: [1, 1, 1, 0, 0, 1],
        scaleX: [1, -1, 1, -1, 1],
        transition: {
          y: { duration: BURST_MS / 1000, times: [0, 0.26, 0.48, 0.5, 0.82, 1], ease: "easeInOut" },
          opacity: { duration: BURST_MS / 1000, times: [0, 0.26, 0.48, 0.5, 0.82, 1] },
          scaleX: { duration: 0.6, ease: "linear" },
        },
      }
    : live
      ? { y: [0, -1.6, 0], opacity: 1, scaleX: 1, transition: loop(3.2) }
      : undefined;

  return (
    <MotionConfig reducedMotion="user">
      <svg
        viewBox="0 0 160 150"
        width={size ?? "100%"}
        height={size ? (size * 150) / 160 : undefined}
        className={className}
        role="img"
        aria-label={text}
        style={{ overflow: "visible", cursor: animated ? "pointer" : undefined, touchAction: "manipulation" }}
        onPointerEnter={(e) => {
          if (e.pointerType === "mouse") start(true);
        }}
        onPointerDown={() => start(true)}
      >
        <title>{text}</title>
        <defs>
          <linearGradient id={`${uid}-b`} x1="0.2" y1="0" x2="0.8" y2="1">
            <stop offset="0" stopColor={pal.light} />
            <stop offset="0.6" stopColor={pal.body} />
            <stop offset="1" stopColor={pal.dark} />
          </linearGradient>
          <clipPath id={`${uid}-c`}>
            <path d={MOCHI_BODY} />
          </clipPath>
          {/* hanya bagian di atas bibir celah yang terlihat → koin benar-benar "masuk" */}
          <clipPath id={`${uid}-s`}>
            <rect x={-40} y={-80} width={240} height={133.6} />
          </clipPath>
        </defs>

        <Pivot x={80} y={141} animate={shadowAnim}>
          <ellipse cx={80} cy={141} rx={48} ry={5.5} fill={INK} opacity={live ? undefined : 0.16} />
        </Pivot>

        <Pivot x={80} y={138} animate={bodyAnim}>
          {/* kaki belakang */}
          {chick ? (
            <g>
              {[62, 96].map((x) => (
                <g key={x}>
                  <ellipse cx={x} cy={136} rx={10} ry={4.6} fill="#E07A5F" {...LINE} strokeWidth={2.2} />
                  <path d={`M${x - 3.4} 134.5 v3 M${x + 3.4} 134.5 v3`} stroke={INK} strokeWidth={1.4} strokeLinecap="round" />
                </g>
              ))}
            </g>
          ) : (
            <g>
              <rect x={31} y={119} width={17} height={19} rx={7.5} fill={pal.dark} {...LINE} />
              <rect x={112} y={119} width={17} height={19} rx={7.5} fill={pal.dark} {...LINE} />
            </g>
          )}

          <MochiBack id={id} pal={pal} live={live} playing={playing} />

          {/* badan mochi */}
          <path d={MOCHI_BODY} fill={`url(#${uid}-b)`} />
          <g clipPath={`url(#${uid}-c)`}>
            <MochiMarks id={id} pal={pal} />
            <path d="M34 92 C34 72 46 60 62 56" fill="none" stroke="#fff" strokeWidth={5} strokeLinecap="round" opacity={0.55} />
            <circle cx={32.5} cy={101} r={2.4} fill="#fff" opacity={0.55} />
          </g>
          <path d={MOCHI_BODY} fill="none" {...LINE} strokeWidth={3} />

          {/* kaki depan */}
          {!chick &&
            [58, 100].map((x) => (
              <g key={x}>
                <path d={`M${x - 9.5} 125 v6 a9.5 7.5 0 0 0 19 0 v-6`} fill={pal.body} {...LINE} />
                <path d={`M${x - 3} 137.4 v-3 M${x + 3} 137.4 v-3`} stroke={INK} strokeWidth={1.5} strokeLinecap="round" opacity={0.75} />
              </g>
            ))}
          {chick && (
            <g>
              <Pivot x={28} y={90} animate={flapAnim(live, playing)}>
                <path d="M29 86 C14 90 12 107 23 114 C31 110 34 100 33 90Z" fill={pal.dark} {...LINE} />
              </Pivot>
              <Mirror>
                <Pivot x={28} y={90} animate={flapAnim(live, playing, 0.4)}>
                  <path d="M29 86 C14 90 12 107 23 114 C31 110 34 100 33 90Z" fill={pal.dark} {...LINE} />
                </Pivot>
              </Mirror>
            </g>
          )}

          {/* celah + koin */}
          <rect x={65} y={50.4} width={30} height={6.6} rx={3.3} fill={INK} />
          <g clipPath={`url(#${uid}-s)`}>
            <g transform="translate(80 46.5)">
              <motion.g style={ORIGIN0} initial={false} animate={coinAnim}>
                <CoinFace r={10} />
              </motion.g>
            </g>
          </g>
          <path d="M67 55.4 Q80 58.6 93 55.4" fill="none" stroke={pal.light} strokeWidth={1.6} strokeLinecap="round" opacity={0.9} />

          {/* wajah */}
          {frog && (
            <g>
              <circle cx={50} cy={56} r={10.5} fill="#fff" {...LINE} strokeWidth={2.2} />
              <circle cx={110} cy={56} r={10.5} fill="#fff" {...LINE} strokeWidth={2.2} />
            </g>
          )}
          <Cheek x={fx - (frog ? 36 : 33)} y={frog ? 98 : 101} />
          <Cheek x={fx + (frog ? 36 : 31)} y={frog ? 98 : 101} />
          <MochiMuzzle id={id} pal={pal} mood={mood} active={playing} live={live} />
          <Eye x={fx - eyeDx} y={eyeY} mode={eyeMode} s={eyeS} side={-1} live={live} />
          <Eye x={fx + eyeDx} y={eyeY} mode={eyeMode} s={eyeS * (frog ? 1 : 0.94)} side={1} live={live} />
        </Pivot>

        <CoinStack x={22} baseY={133} n={coinCountFor(p / 100)} playing={playing} live={live} />

        {live && mood === "sleepy" && !playing && <Zzz x={118} y={44} />}
        {live && mood === "rich" && !playing && (
          <g>
            <Twinkle x={18} y={52} s={6} repeat />
            <Twinkle x={146} y={44} s={7} delay={0.6} repeat />
            <Twinkle x={150} y={106} s={5} delay={1.2} repeat />
          </g>
        )}

        {/* partikel sekunder setelah koin masuk */}
        {playing && (
          <g key={play}>
            <g transform="translate(80 53)">
              <motion.ellipse
                style={ORIGIN0}
                rx={16}
                ry={5}
                fill="none"
                stroke={GOLD}
                strokeWidth={2.4}
                initial={{ scale: 0.3, opacity: 0 }}
                animate={{ scale: [0.3, 1.5, 2.1], opacity: [0, 0.95, 0] }}
                transition={{ duration: 0.55, delay: 0.72, ease: "easeOut" }}
              />
            </g>
            <Twinkle x={24} y={50} s={6.5} delay={0.8} />
            <Twinkle x={142} y={40} s={7.5} delay={0.92} />
            <Twinkle x={150} y={98} s={5} delay={1.02} />
            <FloatUp x={112} y={38} delay={0.82}>
              <Heart />
            </FloatUp>
            <FloatUp x={40} y={32} delay={0.96} rise={18}>
              <g transform="scale(.8)">
                <Heart />
              </g>
            </FloatUp>
          </g>
        )}
      </svg>
    </MotionConfig>
  );
}

/* ═══════════════════════════════════════════════════════════════
 *  DOMPET MOCHI
 * ═══════════════════════════════════════════════════════════════ */

export type MochiWalletId = "dompi" | "dompi-zaitun" | "dompi-madu" | "dompi-kopi" | "kiko" | "pundi";
export type LeatherTone = "terakota" | "zaitun" | "madu" | "kopi" | "merona";

interface Leather {
  body: string;
  light: string;
  dark: string;
  flap: string;
}

const LEATHER: Record<LeatherTone, Leather> = {
  terakota: { body: "#C86D51", light: "#DD8669", dark: "#A45037", flap: "#D9795C" },
  zaitun: { body: "#529463", light: "#74B484", dark: "#2E6F40", flap: "#63A574" },
  madu: { body: "#D99B26", light: "#F4B942", dark: "#B07A14", flap: "#E8AB34" },
  kopi: { body: "#8A5A44", light: "#A57158", dark: "#6B4030", flap: "#98654D" },
  merona: { body: "#E57A84", light: "#F4ACB7", dark: "#C75C68", flap: "#EE8E98" },
};

const WALLET_LEATHER: Record<MochiWalletId, LeatherTone> = {
  dompi: "terakota",
  "dompi-zaitun": "zaitun",
  "dompi-madu": "madu",
  "dompi-kopi": "kopi",
  kiko: "merona",
  pundi: "terakota",
};

const MOCHI_WALLET_IDS: readonly string[] = ["dompi", "dompi-zaitun", "dompi-madu", "dompi-kopi", "kiko", "pundi"];
export const isMochiWallet = (id: string | undefined): id is MochiWalletId => Boolean(id && MOCHI_WALLET_IDS.includes(id));

interface WalletArt {
  uid: string;
  lea: Leather;
  /** Isi 0..1. */
  p: number;
  mood: MochiMood;
  eyeMode: EyeMode;
  /** Sedang dimainkan (sekali jalan). */
  playing: boolean;
  /** Tutup terangkat & isi mengipas (dimainkan atau ditahan lewat `open`). */
  fan: boolean;
  live: boolean;
  locked: boolean;
}

const springTo = (delay = 0): Transition => ({ type: "spring", stiffness: 260, damping: 12, delay });

function Bill({ top, fill, edge }: { top: number; fill: string; edge: string }) {
  return (
    <g>
      <rect x={44} y={top} width={72} height={78} rx={6} fill={fill} {...LINE} strokeWidth={2.2} />
      <rect x={48.6} y={top + 4.6} width={62.8} height={68} rx={3.4} fill="none" stroke={edge} strokeWidth={1.3} opacity={0.85} />
      <circle cx={80} cy={top + 17} r={6.6} fill="none" stroke={edge} strokeWidth={1.6} />
      <path d={`M77.4 ${top + 19.6} v-5.4 h2.6 q2 0 2 1.7 q0 1.7 -2 1.7 h-2.4 M80.2 ${top + 17.6} l2.2 2.2`} fill="none" stroke={edge} strokeWidth={1.2} strokeLinecap="round" strokeLinejoin="round" />
      <path d={`M52.6 ${top + 13} q0 -4.4 4.4 -4.4 M107.4 ${top + 13} q0 -4.4 -4.4 -4.4`} fill="none" stroke={edge} strokeWidth={1.5} strokeLinecap="round" />
      <circle cx={55.4} cy={top + 11.4} r={1.1} fill={edge} />
      <circle cx={104.6} cy={top + 11.4} r={1.1} fill={edge} />
    </g>
  );
}

const BILLS = [
  { fill: "#2E6F40", edge: "#74B484", idle: -7, fan: -19 },
  { fill: "#529463", edge: "#CFE7D3", idle: 1, fan: -1 },
  { fill: "#74B484", edge: "#EEF7EF", idle: 8, fan: 18 },
] as const;

/** Dompi — dompet kulit lipat: lembaran uang & kartu mengintip, kancing emas jadi hidung. */
function DompiArt({ uid, lea, p, mood, eyeMode, playing, fan, live, locked }: WalletArt) {
  const bills = p <= 0 ? 0 : p < 0.1 ? 1 : p < 0.35 ? 2 : 3;
  const rise = p * 8;
  const tilt = (idle: number, open: number, i: number): TargetAndTransition | undefined =>
    live ? (fan ? { rotate: open, y: -9, transition: springTo(0.22 + i * 0.07) } : { rotate: idle, y: 0, transition: { type: "spring", stiffness: 160, damping: 16 } }) : undefined;
  const still = (idle: number) => (live ? undefined : `rotate(${idle} 80 120)`);
  return (
    <g>
      {/* punggung dompet */}
      <rect x={22} y={52} width={116} height={62} rx={17} fill={lea.dark} {...LINE} />
      <path d="M30 60 H130" stroke={INK} strokeWidth={1.4} strokeLinecap="round" opacity={0.25} />

      {/* isi: kartu krem, uang kertas, kartu emas */}
      <g transform={still(-7)}>
        <Pivot x={80} y={120} animate={tilt(-7, -21, 0)}>
          <rect x={34} y={40 - rise * 0.5} width={42} height={56} rx={6} fill="#FBF7F0" {...LINE} strokeWidth={2.2} />
          <path d={`M40 ${49 - rise * 0.5} h20 M40 ${54.5 - rise * 0.5} h12`} stroke="#D9CDB8" strokeWidth={2.2} strokeLinecap="round" />
        </Pivot>
      </g>
      {BILLS.slice(0, bills).map((b, i) => (
        <g key={i} transform={still(b.idle)}>
          <Pivot x={80} y={120} animate={tilt(b.idle, b.fan, i + 1)}>
            <Bill top={31 - rise + i * 2.6} fill={b.fill} edge={b.edge} />
          </Pivot>
        </g>
      ))}
      <g transform={still(11)}>
        <Pivot x={80} y={120} animate={tilt(11, 25, 4)}>
          <rect x={88} y={40 - rise * 0.5} width={44} height={68} rx={6} fill={GOLD_DARK} {...LINE} strokeWidth={2.2} />
          <rect x={94} y={46 - rise * 0.5} width={9} height={7} rx={2} fill={GOLD_SOFT} stroke={INK} strokeWidth={1.2} />
          <path d={`M108 ${49.5 - rise * 0.5} h18`} stroke="#B07A14" strokeWidth={2.4} strokeLinecap="round" />
        </Pivot>
      </g>

      {/* badan depan */}
      <rect x={18} y={60} width={124} height={75} rx={22} fill={`url(#${uid}-l)`} {...LINE} strokeWidth={3} />
      <rect x={24.5} y={66.5} width={111} height={62} rx={16.5} fill="none" stroke="#FBF7F0" strokeWidth={1.6} strokeDasharray="4.5 4.5" strokeLinecap="round" opacity={0.8} />
      <path d="M30 124 L46 106 M39 127.5 L49 116.5" stroke="#fff" strokeWidth={3.2} strokeLinecap="round" opacity={0.22} />
      <Mouth x={80} y={119.5} mood={mood} active={playing} />

      {/* tutup + wajah */}
      <Pivot x={80} y={60} animate={live ? (fan ? { scaleY: 0.84, y: -2.5, transition: springTo(0.16) } : { scaleY: 1, y: 0, transition: { type: "spring", stiffness: 200, damping: 14 } }) : undefined}>
        <path d="M18 82 Q18 60 40 60 H120 Q142 60 142 82 V86 Q142 97 127 98 C110 99 96 104.5 80 104.5 C64 104.5 50 99 33 98 Q18 97 18 86Z" fill={lea.flap} {...LINE} strokeWidth={3} />
        <path d="M26 90 C44 92.6 60 97.6 80 97.6 C100 97.6 116 92.6 134 90" fill="none" stroke="#FBF7F0" strokeWidth={1.6} strokeDasharray="4.5 4.5" strokeLinecap="round" opacity={0.8} />
        <path d="M31 73 Q35 66.6 46 66" fill="none" stroke="#fff" strokeWidth={4} strokeLinecap="round" opacity={0.45} />
        <Cheek x={33} y={89} color={lea.dark === "#C75C68" ? "#FFE5EC" : "#FFCAD4"} />
        <Cheek x={127} y={89} color={lea.dark === "#C75C68" ? "#FFE5EC" : "#FFCAD4"} />
        <Eye x={53} y={80} mode={eyeMode} side={-1} live={live} />
        <Eye x={107} y={80} mode={eyeMode} side={1} live={live} />
        {/* kancing emas (hidung) */}
        <rect x={71.5} y={95} width={17} height={18} rx={8} fill={lea.flap} {...LINE} strokeWidth={2.4} />
        {locked ? (
          <Padlock x={80} y={104} />
        ) : (
          <g>
            <circle cx={80} cy={105.5} r={6} fill={GOLD} {...LINE} strokeWidth={2} />
            <circle cx={80} cy={105.5} r={3} fill="none" stroke={GOLD_DARK} strokeWidth={1.2} />
            <motion.path d="M76.6 103.6 q1.6 -2.6 4 -2.4" fill="none" stroke="#fff" strokeWidth={1.7} strokeLinecap="round" animate={live ? { opacity: [0.35, 1, 0.35], transition: loop(2.2) } : undefined} />
          </g>
        )}
      </Pivot>
    </g>
  );
}

/** Kiko — dompet koin kiss-lock: bingkai emas, dua bola pengunci, koin melompat dari mulutnya. */
function KikoArt({ uid, lea, p, mood, eyeMode, playing, fan, live, locked }: WalletArt) {
  const ball = (dir: -1 | 1): TargetAndTransition | undefined =>
    live ? (fan ? { x: dir * 3.4, y: -2.4, rotate: dir * 18, transition: springTo(0.14) } : { x: 0, y: 0, rotate: 0, transition: { type: "spring", stiffness: 200, damping: 14 } }) : undefined;
  return (
    <g>
      <ellipse cx={58} cy={135} rx={11.5} ry={5} fill={lea.dark} {...LINE} strokeWidth={2.2} />
      <ellipse cx={102} cy={135} rx={11.5} ry={5} fill={lea.dark} {...LINE} strokeWidth={2.2} />
      {/* bagian dalam mulut dompet */}
      <path d="M26 86 C34 62 126 62 134 86Z" fill={lea.dark} {...LINE} />
      <PeekCoins spots={[[57, 66], [103, 66], [80, 56]]} p={p} playing={playing} live={live} />
      {/* kantong */}
      <path d="M27 84 C17 100 19 124 36 132 C54 139 106 139 124 132 C141 124 143 100 133 84 C118 72 42 72 27 84Z" fill={`url(#${uid}-l)`} {...LINE} strokeWidth={3} />
      <g fill={CREAM} opacity={0.6}>
        <circle cx={38} cy={120} r={3} />
        <circle cx={58} cy={129} r={2.4} />
        <circle cx={122} cy={119} r={3} />
        <circle cx={103} cy={129} r={2.4} />
        <circle cx={133.5} cy={101} r={2.2} />
        <circle cx={26.5} cy={103} r={2.2} />
        <circle cx={80} cy={126.5} r={2} />
      </g>
      <path d="M31 112 C29 100 33 92 39 88" fill="none" stroke="#fff" strokeWidth={4.4} strokeLinecap="round" opacity={0.4} />
      {/* bingkai emas */}
      <path d="M21 89 C27 57 133 57 139 89 C127 75 33 75 21 89Z" fill={GOLD} {...LINE} strokeWidth={2.8} />
      <path d="M36 74 C50 66.4 66 64.4 80 64.4" fill="none" stroke={GOLD_SOFT} strokeWidth={2.2} strokeLinecap="round" />
      {/* bola pengunci */}
      <Pivot x={76} y={66} animate={ball(-1)}>
        <circle cx={74} cy={59.5} r={6.4} fill={GOLD} {...LINE} strokeWidth={2.2} />
        <path d="M71 57.6 q1.4 -2.4 3.6 -2.2" fill="none" stroke="#fff" strokeWidth={1.6} strokeLinecap="round" />
      </Pivot>
      <Pivot x={84} y={66} animate={ball(1)}>
        <circle cx={86} cy={59.5} r={6.4} fill={GOLD} {...LINE} strokeWidth={2.2} />
        <path d="M83 57.6 q1.4 -2.4 3.6 -2.2" fill="none" stroke="#fff" strokeWidth={1.6} strokeLinecap="round" />
      </Pivot>
      {locked && <Padlock x={80} y={80} />}
      {/* wajah */}
      <Cheek x={43} y={114} color="#FFE5EC" />
      <Cheek x={117} y={114} color="#FFE5EC" />
      <Eye x={60} y={103} mode={eyeMode} side={-1} live={live} />
      <Eye x={100} y={103} mode={eyeMode} side={1} live={live} />
      <Mouth x={80} y={111} mood={mood} active={playing} />
    </g>
  );
}

/** Pundi — kantong serut kain krem: tali terakota berpita, koin menyembul dari lehernya. */
function PundiArt({ uid, p, mood, eyeMode, playing, fan, live, locked }: WalletArt) {
  return (
    <g>
      <PeekCoins spots={[[65, 47], [97, 48], [81, 41]]} p={p} playing={playing} live={live} />
      {/* kantong */}
      <path d="M46 72 C24 88 16 114 30 129 C46 139 114 139 130 129 C144 114 136 88 114 72 C100 68 60 68 46 72Z" fill={`url(#${uid}-k)`} {...LINE} strokeWidth={3} />
      <path d="M30 116 C27 104 31 95 38 89" fill="none" stroke="#fff" strokeWidth={4.4} strokeLinecap="round" opacity={0.7} />
      <path d="M96 127 l3.4 -3.4 M103 129 l3.4 -3.4 M46 126 l3.4 3.4" stroke="#C9B99E" strokeWidth={1.6} strokeLinecap="round" />
      {/* tambalan */}
      <g transform="rotate(-9 113 116)">
        <rect x={104} y={108} width={19} height={16} rx={3.4} fill="#F4A261" {...THIN} />
        <rect x={106.6} y={110.6} width={13.8} height={10.8} rx={1.6} fill="none" stroke="#FBF7F0" strokeWidth={1.2} strokeDasharray="2.4 2.4" />
      </g>
      {/* leher berkerut */}
      <Pivot x={80} y={74} animate={live ? (fan ? { scaleX: 1.07, scaleY: 0.88, transition: springTo(0.14) } : { scaleX: 1, scaleY: 1, transition: { type: "spring", stiffness: 200, damping: 14 } }) : undefined}>
        <path d="M47 74 C38 60 44 46 54 51 C57 41 69 41 71 50 C76 41 87 41 90 50 C94 42 105 43 107 51 C116 46 121 60 113 74 C96 79 64 79 47 74Z" fill="#FFFDF9" {...LINE} />
        <path d="M61 55 L63 70 M80 53 V72 M99 55 L97 70" stroke={INK} strokeWidth={1.6} strokeLinecap="round" opacity={0.22} />
      </Pivot>
      {/* tali + pita */}
      <path d="M45 73 Q80 83 115 73" fill="none" stroke={INK} strokeWidth={7.4} strokeLinecap="round" />
      <path d="M45 73 Q80 83 115 73" fill="none" stroke="#C86D51" strokeWidth={3.2} strokeLinecap="round" />
      <path d="M110 77 l-4.4 10.5 M114 77 l5.4 10" fill="none" stroke={INK} strokeWidth={5.6} strokeLinecap="round" />
      <path d="M110 77 l-4.4 10.5 M114 77 l5.4 10" fill="none" stroke="#C86D51" strokeWidth={2.2} strokeLinecap="round" />
      <ellipse cx={104.5} cy={71} rx={7} ry={4} fill="#E07A5F" {...THIN} transform="rotate(-24 104.5 71)" />
      <ellipse cx={120} cy={72} rx={7} ry={4} fill="#E07A5F" {...THIN} transform="rotate(26 120 72)" />
      <circle cx={112} cy={75} r={3.4} fill="#C86D51" {...THIN} />
      {locked && <Padlock x={76} y={84} />}
      {/* wajah */}
      <Cheek x={45} y={112} />
      <Cheek x={111} y={112} />
      <Eye x={60} y={101} mode={eyeMode} side={-1} live={live} />
      <Eye x={96} y={101} mode={eyeMode} side={1} live={live} />
      <Mouth x={78} y={109.5} mood={mood} active={playing} />
    </g>
  );
}

export interface LeatherWalletIllustrationProps {
  /** Karakter dompet. Default "dompi". */
  variant?: MochiWalletId;
  /** Warna kulit pengganti (mis. mengikuti jenis dompet). Hanya berlaku untuk keluarga Dompi. */
  leather?: LeatherTone;
  /** Lebar dalam px. Kosong = mengikuti lebar wadah. */
  size?: number;
  className?: string;
  /** Matikan untuk gambar diam. Default true. */
  animated?: boolean;
  /** Paksa suasana hati; kosong = dihitung dari `ratio` & `allocated`. */
  mood?: MochiMood;
  onInteract?: () => void;
  /** Sisa saldo / alokasi, 0..1. Default 0.7. */
  ratio?: number;
  allocated?: number;
  locked?: boolean;
  /** Berubah tiap ada isi ulang agar animasi diputar lagi. */
  pulseKey?: number;
  /** Tahan tutup terbuka & isi mengipas. */
  open?: boolean;
  /** Muncul membesar dengan pegas. */
  entrance?: boolean;
  label?: string;
}

/** Suasana dompet dari sisa saldo: 0 alokasi mengantuk, ≥90% kaya, ≥35% senang, ≥10% cemas, sisanya pusing. */
export function walletMoodFor(ratio: number, allocated: number): MochiMood {
  if (allocated <= 0) return "sleepy";
  if (ratio >= 0.9) return "rich";
  if (ratio >= 0.35) return "happy";
  if (ratio >= 0.1) return "worried";
  return "empty";
}

export function LeatherWalletIllustration({
  variant = "dompi",
  leather,
  size,
  className,
  animated = true,
  mood: moodProp,
  onInteract,
  ratio = 0.7,
  allocated = 1,
  locked = false,
  pulseKey = 0,
  open = false,
  entrance = false,
  label,
}: LeatherWalletIllustrationProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const id: MochiWalletId = isMochiWallet(variant) ? variant : "dompi";
  const dompi = id !== "kiko" && id !== "pundi";
  const lea = LEATHER[dompi && leather ? leather : WALLET_LEATHER[id]];
  const p = allocated <= 0 ? 0 : Math.max(0, Math.min(1, ratio));
  const mood: MochiMood = moodProp ?? walletMoodFor(p, allocated);
  const { play, playing, start } = useBurst(animated, pulseKey, onInteract);
  const live = animated;
  const fan = playing || open;
  const eyeMode = eyeModeOf(mood, playing || open);
  const text = label ?? `Dompet terisi ${Math.round(p * 100)} persen${locked ? ", terkunci" : ""}`;
  const art: WalletArt = { uid, lea, p, mood, eyeMode, playing, fan, live, locked };
  const jittery = mood === "worried" || mood === "empty";

  const bodyAnim: TargetAndTransition | undefined = playing
    ? {
        scaleX: [1, 1.07, 0.96, 1.01, 1],
        scaleY: [1, 0.9, 1.06, 0.99, 1],
        rotate: [0, 0, -3, -2, 0],
        y: [0, 2, -5, -3, 0],
        transition: once(1.3, [0, 0.14, 0.34, 0.72, 1]),
      }
    : live
      ? { rotate: jittery ? [-1.6, 1.6, -1.6] : [-1.1, 1.1, -1.1], scaleY: [1, 1.015, 1], scaleX: 1, y: 0, transition: loop(jittery ? 0.6 : 4) }
      : undefined;
  const shadowAnim: TargetAndTransition | undefined = playing
    ? { scaleX: [1, 1.06, 0.86, 0.94, 1], transition: once(1.3, [0, 0.14, 0.34, 0.72, 1]) }
    : live
      ? { scaleX: 1, transition: { duration: 0.2 } }
      : undefined;

  return (
    <MotionConfig reducedMotion="user">
      <motion.svg
        viewBox="0 0 160 150"
        width={size ?? "100%"}
        height={size ? (size * 150) / 160 : undefined}
        className={className}
        role="img"
        aria-label={text}
        style={{ overflow: "visible", cursor: animated ? "pointer" : undefined, touchAction: "manipulation" }}
        initial={entrance ? { scale: 0.2, opacity: 0, rotate: -12 } : false}
        animate={entrance ? { scale: 1, opacity: 1, rotate: 0 } : undefined}
        transition={{ type: "spring", stiffness: 260, damping: 16 }}
        onPointerEnter={(e) => {
          if (e.pointerType === "mouse") start(true);
        }}
        onPointerDown={() => start(true)}
      >
        <title>{text}</title>
        <defs>
          <linearGradient id={`${uid}-l`} x1="0.2" y1="0" x2="0.8" y2="1">
            <stop offset="0" stopColor={lea.light} />
            <stop offset="0.5" stopColor={lea.body} />
            <stop offset="1" stopColor={lea.dark} />
          </linearGradient>
          <linearGradient id={`${uid}-k`} x1="0.2" y1="0" x2="0.8" y2="1">
            <stop offset="0" stopColor="#FFFDF9" />
            <stop offset="0.55" stopColor="#F3ECE1" />
            <stop offset="1" stopColor="#DFD1BA" />
          </linearGradient>
        </defs>

        <Pivot x={80} y={141} animate={shadowAnim}>
          <ellipse cx={80} cy={141} rx={56} ry={5.5} fill={INK} opacity={0.16} />
        </Pivot>

        <Pivot x={80} y={138} animate={bodyAnim}>
          {id === "kiko" ? <KikoArt {...art} /> : id === "pundi" ? <PundiArt {...art} /> : <DompiArt {...art} />}
        </Pivot>

        <CoinStack x={136} baseY={133} n={coinCountFor(p)} playing={playing} live={live} />

        {live && mood === "worried" && !playing && <SweatDrop x={146} y={62} />}
        {live && mood === "sleepy" && !playing && <Zzz x={132} y={46} />}
        {live && mood === "rich" && !playing && (
          <g>
            <Twinkle x={14} y={58} s={6} repeat />
            <Twinkle x={148} y={50} s={7} delay={0.7} repeat />
          </g>
        )}

        {playing && (
          <g key={play}>
            <FloatUp x={24} y={48} delay={0.5}>
              <RpMark />
            </FloatUp>
            <FloatUp x={142} y={86} delay={0.74} rise={26}>
              <RpMark />
            </FloatUp>
            <Twinkle x={140} y={34} s={7} delay={0.56} />
            <Twinkle x={16} y={78} s={5.5} delay={0.7} />
            <Twinkle x={96} y={22} s={5} delay={0.84} />
          </g>
        )}
      </motion.svg>
    </MotionConfig>
  );
}

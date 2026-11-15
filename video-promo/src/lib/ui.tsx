import React from "react";
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { C, FONT, SPRING } from "./theme";
import { clampOpts, ease, rnd, useEnter } from "./motion";

/** Tactile "Duolingo physics" surface: espresso border + solid offset lip (no blurry shadows). */
export const tactile = (bg: string = C.white, lip: string = C.ink, lipH = 6, radius = 28): React.CSSProperties => ({
  background: bg,
  border: `3px solid ${C.ink}`,
  borderRadius: radius,
  boxShadow: `0 ${lipH}px 0 0 ${lip}`,
});

export const Card: React.FC<{ style?: React.CSSProperties; bg?: string; lip?: string; children?: React.ReactNode }> = ({
  style, bg, lip, children,
}) => <div style={{ ...tactile(bg, lip ?? C.ink), ...style }}>{children}</div>;

export const Chip: React.FC<{
  children: React.ReactNode; bg?: string; color?: string; size?: number; style?: React.CSSProperties;
}> = ({ children, bg = C.honeySoft, color = C.ink, size = 26, style }) => (
  <div
    style={{
      display: "inline-flex", alignItems: "center", gap: 10, padding: "8px 20px", borderRadius: 999,
      background: bg, color, border: `3px solid ${C.ink}`, boxShadow: `0 4px 0 0 ${C.ink}`,
      fontFamily: FONT.body, fontWeight: 800, fontSize: size, whiteSpace: "nowrap", ...style,
    }}
  >
    {children}
  </div>
);

/** Chunky progress bar with white shine strip. */
export const Bar: React.FC<{ value: number; color: string; track?: string; h?: number; w?: number | string }> = ({
  value, color, track = C.vanilla, h = 30, w = "100%",
}) => (
  <div style={{ width: w, height: h, borderRadius: 999, background: track, border: `3px solid ${C.ink}`, overflow: "hidden", position: "relative" }}>
    <div style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%`, height: "100%", background: color, borderRadius: 999, position: "relative" }}>
      <div style={{ position: "absolute", left: 10, right: 10, top: 4, height: Math.max(4, h * 0.2), borderRadius: 999, background: "rgba(255,255,255,0.45)" }} />
    </div>
  </div>
);

export interface KineticProps {
  words: string[];
  start?: number;
  size?: number;
  color?: string;
  /** word index → highlight colour (marker wipe behind word) */
  highlight?: Record<number, string>;
  gap?: number;
  stagger?: number;
  align?: "left" | "center";
  family?: string;
  weight?: number;
  /** frame (local) when the whole phrase exits */
  exitAt?: number;
}

/** LAYER 4 — kinetic typography: per-word spring entrance (opacity + y + scale + rotateX + blur) + highlighter wipe. */
export const Kinetic: React.FC<KineticProps> = ({
  words, start = 0, size = 120, color = C.ink, highlight = {}, gap = 0.28, stagger = 5,
  align = "left", family = FONT.display, weight = 700, exitAt,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const ex = exitAt !== undefined ? ease(frame, exitAt, exitAt + 10, Easing.bezier(0.55, 0, 1, 0.45)) : 0;
  return (
    <div
      style={{
        display: "flex", flexWrap: "wrap", gap: `0 ${size * gap}px`, justifyContent: align === "center" ? "center" : "flex-start",
        perspective: 900, fontFamily: family, fontWeight: weight, fontSize: size, color, lineHeight: 1.08,
        opacity: 1 - ex, transform: `translateY(${-ex * 30}px)`,
      }}
    >
      {words.map((w, i) => {
        const d = start + i * stagger;
        const p = spring({ frame: frame - d, fps, config: SPRING.bounce });
        const op = interpolate(p, [0, 0.5], [0, 1], clampOpts);
        const wipe = highlight[i] ? ease(frame, d + 8, d + 24) : 0;
        return (
          <span key={i} style={{ position: "relative", display: "inline-block" }}>
            {highlight[i] && (
              <span
                style={{
                  position: "absolute", left: -8, right: -8, bottom: size * 0.04, height: size * 0.42, background: highlight[i],
                  borderRadius: 12, transformOrigin: "0 50%", transform: `scaleX(${wipe}) rotate(-1.2deg)`, zIndex: 0,
                }}
              />
            )}
            <span
              style={{
                position: "relative", zIndex: 1, display: "inline-block", opacity: op,
                transform: `translateY(${(1 - p) * 70}px) scale(${0.7 + 0.3 * p}) rotateX(${(1 - p) * -55}deg)`,
                filter: `blur(${(1 - op) * 10}px)`, transformOrigin: "50% 100%",
              }}
            >
              {w}
            </span>
          </span>
        );
      })}
    </div>
  );
};

/** Fake cursor path with click ripple. Points are in stage coordinates; `clicks` are local frames. */
export const Cursor: React.FC<{ pts: { f: number; x: number; y: number }[]; clicks?: number[]; color?: string }> = ({
  pts, clicks = [], color = C.ink,
}) => {
  const frame = useCurrentFrame();
  const fs = pts.map((p) => p.f);
  const x = interpolate(frame, fs, pts.map((p) => p.x), { ...clampOpts, easing: Easing.bezier(0.45, 0, 0.2, 1) });
  const y = interpolate(frame, fs, pts.map((p) => p.y), { ...clampOpts, easing: Easing.bezier(0.45, 0, 0.2, 1) });
  const pressed = clicks.some((c) => frame >= c && frame < c + 5);
  const appear = ease(frame, fs[0] - 8, fs[0]);
  return (
    <>
      {clicks.map((c, i) => {
        const t = (frame - c) / 22;
        if (t < 0 || t > 1) return null;
        const cp = pts.reduce((best, p) => (Math.abs(p.f - c) < Math.abs(best.f - c) ? p : best), pts[0]);
        const r = Easing.out(Easing.cubic)(t);
        return (
          <div key={i} style={{
            position: "absolute", left: cp.x - 70 * r - 6, top: cp.y - 70 * r - 6, width: 140 * r + 12, height: 140 * r + 12,
            borderRadius: "50%", border: `5px solid ${C.sky}`, opacity: (1 - t) * 0.9, pointerEvents: "none",
          }} />
        );
      })}
      <svg width={64} height={64} viewBox="0 0 24 24" style={{
        position: "absolute", left: x - 6, top: y - 4, opacity: appear, zIndex: 60,
        transform: `scale(${pressed ? 0.82 : 1})`, transformOrigin: "20% 12%", overflow: "visible",
        filter: "drop-shadow(0 3px 0 rgba(61,53,46,0.35))",
      }}>
        <path d="M5 3l14 8-6 2 4 7-3 1.5-4-7-5 4z" fill={C.white} stroke={color} strokeWidth={1.6} strokeLinejoin="round" />
      </svg>
    </>
  );
};

/** XP / reward toast (ToastHost style). */
export const Toast: React.FC<{ at: number; children: React.ReactNode; icon?: React.ReactNode; accent?: string; x?: number; y?: number; until?: number }> = ({
  at, children, icon, accent = C.matcha, x = 0, y = 0, until,
}) => {
  const { style } = useEnter(at, { y: -80, rotateX: 30, cfg: "bounce", exitAt: until, exitDur: 10 });
  return (
    <div style={{ position: "absolute", left: x, top: y, ...style }}>
      <div style={{ ...tactile(C.white, C.ink, 7, 26), padding: "18px 30px", display: "flex", alignItems: "center", gap: 18, borderLeft: `14px solid ${accent}` }}>
        {icon}
        <div style={{ fontFamily: FONT.display, fontWeight: 700, fontSize: 36, color: C.ink }}>{children}</div>
      </div>
    </div>
  );
};

/** Deterministic particle burst (coins, sparkles) — LAYER 2 energy. */
export const Burst: React.FC<{
  at: number; x: number; y: number; count?: number; colors?: string[]; spread?: number; life?: number; size?: number; gravity?: number;
}> = ({ at, x, y, count = 22, colors = [C.honey, C.matcha, C.sky, C.peach], spread = 380, life = 46, size = 18, gravity = 520 }) => {
  const frame = useCurrentFrame();
  const t = (frame - at) / 30;
  if (frame < at || frame > at + life) return null;
  return (
    <>
      {Array.from({ length: count }).map((_, i) => {
        const a = rnd(i + 1) * Math.PI * 2;
        const sp = (0.35 + rnd(i + 40) * 0.65) * spread;
        const px = x + Math.cos(a) * sp * Math.min(1, t * 2.2);
        const py = y + Math.sin(a) * sp * Math.min(1, t * 2.2) * 0.8 + gravity * t * t * 0.5 - 40;
        const o = 1 - (frame - at) / life;
        const s = size * (0.6 + rnd(i + 90) * 0.9);
        const coin = i % 3 === 0;
        return (
          <div key={i} style={{
            position: "absolute", left: px, top: py, width: s, height: coin ? s : s * 0.6, opacity: o,
            background: colors[i % colors.length], border: `2px solid ${C.ink}`,
            borderRadius: coin ? "50%" : 4, transform: `rotate(${t * (180 + rnd(i) * 360)}deg)`,
          }} />
        );
      })}
    </>
  );
};

/** Receipt slip (Cashbook paper) in JetBrains Mono. */
export const Receipt: React.FC<{ lines: [string, string][]; title: string; total: string; w?: number; hot?: boolean; cold?: boolean }> = ({
  lines, title, total, w = 300, hot, cold,
}) => (
  <div style={{
    width: w, padding: "22px 22px 30px", background: cold ? "#F7FBFF" : C.white, border: `3px solid ${cold ? C.iceInk : C.ink}`,
    borderRadius: 10, boxShadow: `0 6px 0 0 ${cold ? C.iceDeep : C.lipWarm}`, fontFamily: FONT.mono, color: cold ? C.iceInk : C.ink,
    clipPath: "polygon(0 0,100% 0,100% 100%,94% 97%,88% 100%,82% 97%,76% 100%,70% 97%,64% 100%,58% 97%,52% 100%,46% 97%,40% 100%,34% 97%,28% 100%,22% 97%,16% 100%,10% 97%,4% 100%,0 97%)",
  }}>
    <div style={{ fontWeight: 700, fontSize: 22, textAlign: "center", letterSpacing: 2, marginBottom: 10 }}>{title}</div>
    <div style={{ borderTop: `2px dashed ${C.mocha}`, margin: "6px 0 10px" }} />
    {lines.map(([a, b], i) => (
      <div key={i} style={{ display: "flex", justifyContent: "space-between", fontSize: 18, fontWeight: 600, padding: "3px 0" }}>
        <span>{a}</span><span>{b}</span>
      </div>
    ))}
    <div style={{ borderTop: `2px dashed ${C.mocha}`, margin: "10px 0 8px" }} />
    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 22, fontWeight: 700, color: hot ? C.berryLip : undefined }}>
      <span>TOTAL</span><span>{total}</span>
    </div>
  </div>
);

/** Sparkle star used for glints. */
export const Star: React.FC<{ size?: number; color?: string; rot?: number; style?: React.CSSProperties }> = ({ size = 40, color = C.honey, rot = 0, style }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" style={{ transform: `rotate(${rot}deg)`, ...style }}>
    <path d="M12 1 14.6 9.4 23 12 14.6 14.6 12 23 9.4 14.6 1 12 9.4 9.4Z" fill={color} stroke={C.ink} strokeWidth={1.4} strokeLinejoin="round" />
  </svg>
);

/** Positions an absolutely-placed block. */
export const At: React.FC<{ x: number; y: number; w?: number; z?: number; style?: React.CSSProperties; children?: React.ReactNode }> = ({
  x, y, w, z, style, children,
}) => <div style={{ position: "absolute", left: x, top: y, width: w, zIndex: z, ...style }}>{children}</div>;

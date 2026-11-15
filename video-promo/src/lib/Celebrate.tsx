import React from "react";
import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { MedalBadge, type MedalBadgeGlyph, type MedalBadgeTier } from "@/components/illustrations/PraiseBadges";
import { CoinRupiahIcon } from "@/components/illustrations/CozyIcons";
import { C, FONT, SPRING } from "./theme";
import { clampOpts, ease, rnd } from "./motion";
import { Star } from "./ui";

const PALETTE = [C.honey, C.peach, C.matcha, C.sky, C.taro, C.berry, "#FFFFFF"];

/** Radial sunburst rays behind the medals. */
const Sunburst: React.FC<{ cx: number; cy: number; t: number; frame: number }> = ({ cx, cy, t, frame }) => (
  <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, opacity: t * 0.9 }}>
    <g transform={`translate(${cx} ${cy}) rotate(${frame * 0.7}) scale(${0.3 + t * 0.9})`}>
      {Array.from({ length: 18 }).map((_, i) => {
        const a = (i / 18) * Math.PI * 2;
        const w = (Math.PI * 2) / 36;
        const R = 1300;
        return (
          <polygon key={i} points={`0,0 ${Math.cos(a - w) * R},${Math.sin(a - w) * R} ${Math.cos(a + w) * R},${Math.sin(a + w) * R}`} fill={i % 2 ? "rgba(255,200,0,0.5)" : "rgba(255,255,255,0.22)"} />
        );
      })}
    </g>
    <circle cx={cx} cy={cy} r={420} fill="url(#cg)" />
    <defs>
      <radialGradient id="cg"><stop offset="0%" stopColor="#FFF7D6" stopOpacity="0.95" /><stop offset="100%" stopColor="#FFC800" stopOpacity="0" /></radialGradient>
    </defs>
  </svg>
);

/** Confetti cannon: shaped pieces with gravity, drift and 3D flutter. */
const Confetti: React.FC<{ at: number; cx: number; cy: number; count: number; frame: number; fromSides?: boolean }> = ({ at, cx, cy, count, frame, fromSides }) => {
  const t = (frame - at) / 30;
  if (t < 0 || t > 4.2) return null;
  return (
    <>
      {Array.from({ length: count }).map((_, i) => {
        const side = fromSides ? (i % 2 ? 1 : -1) : 0;
        const a = fromSides ? (-Math.PI / 2) + side * (0.55 + rnd(i) * 0.7) * -1 : rnd(i + 1) * Math.PI * 2;
        const sp = fromSides ? 900 + rnd(i + 20) * 900 : 350 + rnd(i + 20) * 950;
        const sx = fromSides ? (side < 0 ? 40 : 1880) : cx;
        const sy = fromSides ? 1000 : cy;
        const drag = Math.exp(-t * 1.1);
        const x = sx + Math.cos(a) * sp * (1 - drag) * 0.9 + Math.sin(t * 3 + i) * 26 * t;
        const y = sy + Math.sin(a) * sp * (1 - drag) * 0.9 + 520 * t * t * 0.55;
        const kind = i % 4;
        const s = 12 + rnd(i + 5) * 20;
        const o = interpolate(t, [0, 0.1, 3.4, 4.2], [0, 1, 1, 0], clampOpts);
        return (
          <div key={i} style={{
            position: "absolute", left: x, top: y, opacity: o, width: kind === 3 ? s * 0.4 : s, height: kind === 3 ? s * 2.4 : kind === 1 ? s : s * 0.6,
            background: PALETTE[i % PALETTE.length], borderRadius: kind === 1 ? "50%" : 3, border: `2px solid ${C.ink}`,
            transform: `rotate(${t * (200 + rnd(i) * 500)}deg) rotateX(${t * 560 * (0.5 + rnd(i + 3))}deg)`,
          }} />
        );
      })}
    </>
  );
};

const Firework: React.FC<{ at: number; x: number; y: number; color: string; frame: number }> = ({ at, x, y, color, frame }) => {
  const t = (frame - at) / 24;
  if (t < 0 || t > 1.2) return null;
  const e = Easing.out(Easing.cubic)(Math.min(1, t));
  return (
    <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      {Array.from({ length: 16 }).map((_, i) => {
        const a = (i / 16) * Math.PI * 2;
        const r0 = 40 + e * 110, r1 = r0 + 60 * (1 - e) + 14;
        return <line key={i} x1={x + Math.cos(a) * r0} y1={y + Math.sin(a) * r0} x2={x + Math.cos(a) * r1} y2={y + Math.sin(a) * r1} stroke={i % 2 ? color : C.white} strokeWidth={9} strokeLinecap="round" opacity={1 - t * 0.85} />;
      })}
      <circle cx={x} cy={y} r={30 + e * 60} fill="none" stroke={color} strokeWidth={6} opacity={1 - t} />
    </svg>
  );
};

export interface CelebrateMedal { tier: MedalBadgeTier; glyph: MedalBadgeGlyph; title: string; size: number; dx: number; dy: number; delay: number }

/**
 * Big, festive medal reveal: dim → sunburst → shockwave rings → 3 medals pop in with overshoot + shine
 * → confetti cannons from both corners + central burst → fireworks → star rain → ribbon banner → points counter.
 * `at` is the local frame the celebration starts on. Renders in 1920x1080 stage coordinates.
 */
export const MedalCelebration: React.FC<{
  at: number; cx?: number; cy?: number; medals: CelebrateMedal[]; banner: string; points: number; pointsLabel: string; end?: number;
}> = ({ at, cx = 960, cy = 470, medals, banner, points, pointsLabel, end = 9999 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const f = frame - at;
  if (f < -2 || frame > end) return null;
  const out = frame > end - 14 ? 1 - ease(frame, end - 14, end) : 1;
  const dim = ease(frame, at, at + 10) * 0.82 * out;
  const rays = ease(frame, at + 2, at + 24, Easing.bezier(0.2, 1.1, 0.3, 1));
  const ban = spring({ frame: f - 26, fps, config: SPRING.bounce });
  const cnt = Math.round(points * ease(frame, at + 34, at + 74, Easing.bezier(0.2, 0.8, 0.2, 1)));
  return (
    <AbsoluteFill style={{ opacity: out, pointerEvents: "none" }}>
      <AbsoluteFill style={{ background: `rgba(58,32,96,${dim})` }} />
      <Sunburst cx={cx} cy={cy} t={rays} frame={f} />
      {[0, 7, 14].map((d, i) => {
        const t = ease(frame, at + d, at + d + 28, Easing.out(Easing.cubic));
        return <div key={i} style={{ position: "absolute", left: cx - 80 - t * 520, top: cy - 80 - t * 520, width: 160 + t * 1040, height: 160 + t * 1040, borderRadius: "50%", border: `${10 - i * 2}px solid ${[C.honey, C.white, C.peach][i]}`, opacity: (1 - t) * 0.9 }} />;
      })}
      <Confetti at={at + 6} cx={cx} cy={cy} count={90} frame={frame} />
      <Confetti at={at + 14} cx={cx} cy={cy} count={46} frame={frame} fromSides />
      <Confetti at={at + 46} cx={cx} cy={cy - 100} count={50} frame={frame} />
      <Firework at={at + 18} x={cx - 560} y={cy - 250} color={C.peach} frame={frame} />
      <Firework at={at + 30} x={cx + 580} y={cy - 280} color={C.sky} frame={frame} />
      <Firework at={at + 44} x={cx + 20} y={cy - 420} color={C.honey} frame={frame} />
      {/* star rain */}
      {Array.from({ length: 18 }).map((_, i) => {
        const t = (f - 12 - i * 3) / 60;
        if (t < 0 || t > 1.4) return null;
        return <div key={i} style={{ position: "absolute", left: 80 + rnd(i + 2) * 1760, top: -60 + t * 1250, opacity: 1 - Math.max(0, t - 1) * 3 }}><Star size={34 + rnd(i) * 40} color={i % 2 ? C.honey : C.peach} rot={f * 3 + i * 50} /></div>;
      })}
      {/* medals */}
      {medals.map((m, i) => {
        const p = spring({ frame: f - 6 - m.delay, fps, config: { damping: 8, stiffness: 150, mass: 0.9 } });
        const wob = Math.sin((f - m.delay) / 6) * 4 * Math.exp(-(f - m.delay) / 40);
        const float = Math.sin((f + i * 9) / 11) * 10;
        const shine = ease(frame, at + 22 + m.delay, at + 44 + m.delay);
        return (
          <div key={i} style={{ position: "absolute", left: cx + m.dx - m.size / 2, top: cy + m.dy - m.size / 2 + float, width: m.size, transform: `scale(${p}) rotate(${wob + (1 - p) * -30}deg)`, filter: `drop-shadow(0 12px 0 rgba(61,53,46,0.25))` }}>
            <MedalBadge tier={m.tier} glyph={m.glyph} title={m.title} />
            <div style={{ position: "absolute", inset: 0, overflow: "hidden", borderRadius: "50%", pointerEvents: "none" }}>
              <div style={{ position: "absolute", top: -20, bottom: -20, width: m.size * 0.22, left: -m.size * 0.3 + shine * m.size * 1.6, background: "rgba(255,255,255,0.65)", transform: "skewX(-20deg)", opacity: shine > 0 && shine < 1 ? 1 : 0 }} />
            </div>
          </div>
        );
      })}
      {/* ribbon banner + points */}
      <div style={{ position: "absolute", left: cx - 520, top: cy + 290, width: 1040, textAlign: "center", transform: `scale(${ban}) rotate(${(1 - ban) * -6}deg)`, opacity: Math.min(1, ban * 1.4) }}>
        <div style={{ display: "inline-block", background: C.berry, border: `4px solid ${C.ink}`, borderBottomWidth: 10, borderRadius: 24, padding: "10px 60px", fontFamily: FONT.display, fontWeight: 700, fontSize: 70, color: C.white, letterSpacing: 2, textShadow: `0 4px 0 ${C.ink}` }}>{banner}</div>
        <div style={{ marginTop: 16, display: "inline-flex", alignItems: "center", gap: 18, background: C.white, border: `4px solid ${C.ink}`, boxShadow: `0 8px 0 0 ${C.ink}`, borderRadius: 999, padding: "8px 38px 8px 22px", marginLeft: 20 }}>
          <CoinRupiahIcon size={74} />
          <span style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 68, color: C.honeyLip }}>+{cnt}</span>
          <span style={{ fontFamily: FONT.display, fontWeight: 700, fontSize: 44, color: C.ink }}>{pointsLabel}</span>
        </div>
      </div>
    </AbsoluteFill>
  );
};

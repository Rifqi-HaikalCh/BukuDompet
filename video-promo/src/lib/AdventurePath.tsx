import React from "react";
import { AbsoluteFill, Easing, interpolate } from "remotion";
import { BIOME_REGIONS, GrowingResourceTree } from "@/components/illustrations/BiomeEnvironment";
import { MochiCompanion } from "@/components/illustrations/MochiCompanion";
import { CustomizablePetAvatar } from "@/components/illustrations/PetAvatarSystem";
import { CoinRupiahIcon, IceShieldIcon, MysteryBoxIcon, WardrobeCostumeIcon, XpStarIcon } from "@/components/illustrations/CozyIcons";
import { C, FONT } from "./theme";
import { breathe, clampOpts, ease, rnd } from "./motion";
import { Burst, Card, Chip } from "./ui";

/** Biome regions the path walks through (indices into BIOME_REGIONS) + English names. */
const REGIONS = [
  { idx: 0, en: "Morning Dew Valley", ground: "#7ED63A", sky: ["#BFE9FF", "#EEF8FF"], wx: "sparkle" },
  { idx: 3, en: "Pastel Sakura Garden", ground: "#F29BA6", sky: ["#FFE3E8", "#FFF5F5"], wx: "petal" },
  { idx: 5, en: "Coral Sand Beach", ground: "#F2C26B", sky: ["#BDE7FF", "#EEF8FF"], wx: "bubble" },
  { idx: 6, en: "Cloud Highlands", ground: "#7CC3F2", sky: ["#CFEAFF", "#F4FBFF"], wx: "cloud" },
] as const;

export const HOP = 24;
export const HOP_START = 14;
export const STEPS = 8;
const STEP_PX = 340;

const REWARDS: Record<number, { icon: "coin" | "shield" | "box" | "xp" | "wardrobe"; label: [string, string]; big?: boolean }> = {
  1: { icon: "coin", label: ["+20 Poin", "+20 Points"] },
  2: { icon: "xp", label: ["+40 XP", "+40 XP"] },
  3: { icon: "box", label: ["+50 Poin", "+50 Points"] },
  4: { icon: "shield", label: ["+1 Perisai", "+1 Shield"] },
  5: { icon: "coin", label: ["+30 Poin", "+30 Points"] },
  6: { icon: "box", label: ["Peti Mingguan!", "Weekly Chest!"], big: true },
  7: { icon: "xp", label: ["+60 XP", "+60 XP"] },
  8: { icon: "wardrobe", label: ["Aksesori baru!", "New accessory!"] },
};

const RewardIcon: React.FC<{ k: keyof typeof REWARD_ICON; size: number }> = ({ k, size }) => {
  const I = REWARD_ICON[k];
  return <I size={size} />;
};
const REWARD_ICON = { coin: CoinRupiahIcon, shield: IceShieldIcon, box: MysteryBoxIcon, xp: XpStarIcon, wardrobe: WardrobeCostumeIcon } as const;

const smooth = (x: number) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };

const hillPath = (off: number, base: number, amp: number, period: number, bottom = 1100) => {
  let d = `M -20 ${bottom}`;
  for (let x = -20; x <= 1960; x += 40) d += ` L ${x} ${base + Math.sin((x + off) / period) * amp + Math.sin((x + off) / (period * 0.43)) * amp * 0.35}`;
  return d + ` L 1960 ${bottom} Z`;
};

const Region: React.FC<{ r: number; scroll: number; frame: number; opacity: number }> = ({ r, scroll, frame, opacity }) => {
  const R = REGIONS[r];
  const meta = BIOME_REGIONS[R.idx];
  return (
    <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: "absolute", inset: 0, opacity }}>
      <defs>
        <linearGradient id={`sky${r}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={R.sky[0]} /><stop offset="1" stopColor={R.sky[1]} /></linearGradient>
      </defs>
      <rect width={1920} height={1080} fill={`url(#sky${r})`} />
      <circle cx={1500} cy={240} r={92 + breathe(frame, 5, 24)} fill="#FFF3A8" opacity={0.5} />
      <circle cx={1500} cy={240} r={54} fill={C.honey} stroke={C.ink} strokeWidth={5} />
      {[0, 1, 2].map((i) => {
        const x = ((frame * (0.5 + i * 0.3) + i * 700) % 2400) - 300;
        return (
          <g key={i} transform={`translate(${x} ${430 + i * 70})`} opacity={0.92}>
            {[[0, 0, 110, 32], [-52, -20, 50, 32], [48, -14, 56, 36]].map(([cx, cy, rx, ry], k) => <ellipse key={`a${k}`} cx={cx} cy={cy} rx={rx + 4} ry={ry + 4} fill={C.ink} />)}
            {[[0, 0, 110, 32], [-52, -20, 50, 32], [48, -14, 56, 36]].map(([cx, cy, rx, ry], k) => <ellipse key={`b${k}`} cx={cx} cy={cy} rx={rx} ry={ry} fill="#fff" />)}
          </g>
        );
      })}
      <path d={hillPath(scroll * 0.12, 700, 50, 170)} fill={meta.hillBack} stroke={C.ink} strokeWidth={5} />
      {Array.from({ length: 7 }).map((_, i) => {
        const x = ((i * 420 - scroll * 0.45) % 2940 + 2940) % 2940 - 320;
        return <GrowingResourceTree key={i} x={x} y={770 + (i % 2) * 18} scale={2.6 - (i % 2) * 0.4} level={4} foliage={meta.treeFoliage} foliageLight={meta.treeFoliageLight} />;
      })}
      <path d={hillPath(scroll * 0.3, 850, 36, 220)} fill={meta.hillFront} stroke={C.ink} strokeWidth={5} />
      <rect x={0} y={930} width={1920} height={150} fill={R.ground} />
      <path d="M0 930 Q480 912 960 930 T1920 930" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth={6} />
      {/* region weather */}
      {Array.from({ length: 16 }).map((_, i) => {
        const x = (rnd(i) * 2000 + Math.sin(frame / 30 + i) * 40 - scroll * 0.2 + 2000) % 1980;
        const y = ((frame * (1.2 + rnd(i + 3) * 1.6) + rnd(i + 6) * 1200) % 1200) - 80;
        if (R.wx === "petal") return <ellipse key={i} cx={x} cy={y} rx={12} ry={7} fill="#FFB5C0" stroke={C.ink} strokeWidth={2} transform={`rotate(${frame * 3 + i * 40} ${x} ${y})`} />;
        if (R.wx === "bubble") return <circle key={i} cx={x} cy={1100 - y} r={8 + rnd(i) * 10} fill="rgba(255,255,255,0.5)" stroke="#fff" strokeWidth={3} />;
        if (R.wx === "cloud") return <ellipse key={i} cx={x} cy={150 + rnd(i) * 500} rx={50 + rnd(i + 2) * 40} ry={18} fill="rgba(255,255,255,0.7)" />;
        return <circle key={i} cx={x} cy={y} r={4 + rnd(i) * 4} fill="#fff" opacity={0.5 + 0.5 * Math.sin(frame / 6 + i)} />;
      })}
    </svg>
  );
};

/**
 * Adventure path: glowing stepping stones scroll under Mochi while the biome changes region
 * every two steps; rewards wait on the stones and pop open when Mochi lands.
 * `f` is frame relative to the start of this phase; `tx` translates.
 */
export const AdventurePath: React.FC<{ f: number; tx: <T>(id: T, en: T) => T; opacity: number }> = ({ f, tx, opacity }) => {
  const hopsFloat = Math.max(0, (f - HOP_START) / HOP);
  const done = Math.min(STEPS, Math.floor(hopsFloat));
  const frac = done >= STEPS ? 0 : hopsFloat - done;
  const e = Easing.inOut(Easing.cubic)(frac);
  const t = Math.min(STEPS, done + (done >= STEPS ? 0 : e));
  const scroll = t * STEP_PX;
  const hopY = done >= STEPS ? 0 : -Math.sin(Math.PI * frac) * 150;
  const squash = done < STEPS && (frac < 0.12 || frac > 0.9) ? 0.94 : 1;
  const sinceLand = f - (HOP_START + done * HOP);

  const regionIdx = Math.min(3, Math.floor(done / 2));
  const bannerAt = HOP_START + regionIdx * 2 * HOP;
  const banner = ease(f, bannerAt, bannerAt + 14, Easing.bezier(0.2, 1.3, 0.3, 1));
  const R = REGIONS[regionIdx];

  const stones = Array.from({ length: STEPS + 3 }).map((_, i) => ({ i, x: 560 + i * STEP_PX - scroll }));

  return (
    <AbsoluteFill style={{ opacity }}>
      {REGIONS.map((_, r) => {
        const o = r === 0 ? 1 : smooth((t - (2 * r - 1.3)) / 1.3);
        return o > 0 ? <Region key={r} r={r} scroll={scroll} frame={f} opacity={o} /> : null;
      })}

      {/* glowing stepping stones */}
      <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        <path d={`M ${-20} 930 ${stones.map((s) => `L ${s.x} 930`).join(" ")}`} stroke="none" fill="none" />
        {stones.map((s) => {
          const lit = s.i <= done;
          const next = s.i === done + 1;
          const pulse = 0.55 + 0.45 * Math.sin(f / 5 + s.i * 1.3);
          const glow = lit ? 0.85 : next ? 0.6 + 0.4 * Math.sin(f / 4) : 0.35 * pulse;
          return (
            <g key={s.i} transform={`translate(${s.x} 936)`}>
              <ellipse cx={0} cy={0} rx={150 + glow * 22} ry={52 + glow * 10} fill={lit ? C.honey : "#FFF3A8"} opacity={glow * 0.55} />
              <ellipse cx={0} cy={0} rx={118} ry={40} fill={lit ? "#FFE27A" : "#E9E0CF"} stroke={C.ink} strokeWidth={5} />
              <ellipse cx={0} cy={-6} rx={92} ry={24} fill={lit ? "#FFF3B0" : "#F6F0E4"} />
              <ellipse cx={0} cy={0} rx={118 + (next ? ((f % 24) / 24) * 60 : 0)} ry={40 + (next ? ((f % 24) / 24) * 20 : 0)} fill="none" stroke={C.honey} strokeWidth={5} opacity={next ? 1 - (f % 24) / 24 : 0} />
              {s.i > 0 && <text x={0} y={12} textAnchor="middle" fontFamily={FONT.display} fontWeight={700} fontSize={34} fill={C.ink} opacity={0.75}>{s.i}</text>}
            </g>
          );
        })}
      </svg>

      {/* rewards waiting on the stones */}
      {stones.map((s) => {
        const rw = REWARDS[s.i];
        if (!rw || s.x < -200 || s.x > 2100) return null;
        const landed = s.i <= done;
        const age = s.i === done ? sinceLand : s.i < done ? 999 : -1;
        const sz = rw.big ? 150 : 104;
        if (landed && age > 34) return null;
        const open = landed ? Math.min(1, age / 10) : 0;
        return (
          <div key={s.i} style={{ position: "absolute", left: s.x - sz / 2, top: 860 - sz - 40 + breathe(f, 9, 9, s.i * 5) - open * 70, opacity: 1 - open * 0.9, transform: `scale(${1 + open * 0.6}) rotate(${landed ? 0 : Math.sin(f / 7 + s.i) * 6}deg)` }}>
            <div style={{ position: "absolute", inset: -26, borderRadius: "50%", background: "radial-gradient(circle, rgba(255,226,122,0.85), rgba(255,226,122,0) 70%)", opacity: 0.6 + 0.4 * Math.sin(f / 5 + s.i) }} />
            <RewardIcon k={rw.icon} size={sz} />
          </div>
        );
      })}
      {stones.map((s) => {
        const rw = REWARDS[s.i];
        if (!rw || s.i !== done || sinceLand < 0 || sinceLand > 46) return null;
        const p = ease(f, HOP_START + done * HOP + 2, HOP_START + done * HOP + 16, Easing.bezier(0.2, 1.4, 0.3, 1));
        return (
          <div key={`c${s.i}`} style={{ position: "absolute", left: 560 - 190, top: 600 - sinceLand * 1.2, width: 380, textAlign: "center", opacity: p * (1 - ease(f, HOP_START + done * HOP + 34, HOP_START + done * HOP + 46)), transform: `scale(${0.6 + p * 0.4})` }}>
            <Chip bg={rw.big ? C.honey : C.matchaSoft} size={rw.big ? 40 : 32}>🎁 {tx(rw.label[0], rw.label[1])}</Chip>
          </div>
        );
      })}
      {done >= 1 && done <= STEPS && sinceLand >= 0 && sinceLand < 3 && REWARDS[done] && (
        <Burst at={HOP_START + done * HOP} x={560} y={900} count={REWARDS[done].big ? 40 : 22} life={44} spread={REWARDS[done].big ? 520 : 320} />
      )}

      {/* companions */}
      <div style={{ position: "absolute", left: 160, top: 740 + hopY * 0.7 + breathe(f, 3, 8), width: 290 }}>
        <CustomizablePetAvatar species="red_panda" stage={4} mood="happy" className="w-full" />
      </div>
      <div style={{ position: "absolute", left: 370, top: 730 + hopY, width: 380, transform: `scale(${1 / squash}, ${squash})`, transformOrigin: "50% 100%" }}>
        <MochiCompanion stage={3} mood="happy" className="w-full" />
      </div>

      {/* region banner + step counter */}
      <div style={{ position: "absolute", left: 60, top: 220, opacity: banner, transform: `translateX(${(1 - banner) * -80}px)` }}>
        <Card bg={C.white} lip={C.matchaLip} style={{ padding: "12px 24px" }}>
          <div style={{ fontFamily: FONT.body, fontWeight: 800, fontSize: 22, color: C.mocha }}>{tx("Wilayah", "Region")} {["I", "II", "III", "IV"][regionIdx]}</div>
          <div style={{ fontFamily: FONT.display, fontWeight: 700, fontSize: 38, color: C.ink }}>{tx(BIOME_REGIONS[R.idx].biomeTitle, R.en)}</div>
        </Card>
      </div>
      <div style={{ position: "absolute", right: 70, top: 56, opacity: ease(f, 6, 18) }}>
        <Chip bg={C.honeySoft} size={34}>👣 {tx("Langkah", "Step")} {Math.min(done, STEPS)}/{STEPS}</Chip>
      </div>
    </AbsoluteFill>
  );
};

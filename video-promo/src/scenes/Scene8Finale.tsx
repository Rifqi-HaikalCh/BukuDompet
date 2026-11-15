import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { BukuDompetLogo } from "@/components/illustrations/BukuDompetLogo";
import { EXTRA_AURA_REG } from "@/components/illustrations/ExtraAuras";
import { EXTRA_BG_REG } from "@/components/illustrations/ExtraBackgrounds";
import { MochiCompanion } from "@/components/illustrations/MochiCompanion";
import { CustomizablePetAvatar } from "@/components/illustrations/PetAvatarSystem";
import { CoinRupiahIcon, DetectiveRadarIcon, FlameStreakIcon, IceShieldIcon, XpStarIcon } from "@/components/illustrations/CozyIcons";
import { C, FONT } from "../lib/theme";
import { breathe, clampOpts, ease, easeIO, rnd, useEnter } from "../lib/motion";
import { Blur, CameraRig, Caption, GradientMesh, PostGrade, Stage } from "../lib/Layers";
import { At, Burst, Chip, Kinetic, Star } from "../lib/ui";
import { useTx } from "../lib/lang";

const Aura = EXTRA_AURA_REG.aura_sun_rays;
const Bg = EXTRA_BG_REG.bg_sunflower_field;

/** Elements from every earlier scene converge on the logo. */
const CONVERGE = [
  { i: <CoinRupiahIcon size={90} />, x: 140, y: 150 },
  { i: <FlameStreakIcon size={96} />, x: 1700, y: 140 },
  { i: <IceShieldIcon size={96} />, x: 220, y: 800 },
  { i: <DetectiveRadarIcon size={90} />, x: 1650, y: 820 },
  { i: <XpStarIcon size={90} />, x: 960, y: 40 },
  { i: <CoinRupiahIcon size={70} />, x: 520, y: 980 },
  { i: <FlameStreakIcon size={70} />, x: 1380, y: 960 },
];

export const Scene8Finale: React.FC = () => {
  const frame = useCurrentFrame();
  const tx = useTx();

  const merge = ease(frame, 0, 34, Easing.bezier(0.6, 0, 0.9, 0.4));
  const flash = Math.max(0, 1 - Math.abs(frame - 34) / 10);
  const cam = easeIO(frame, 0, 180);
  const logo = useEnter(30, { y: 60, scale: 0.3, rotateX: -50, cfg: "bounce" });
  const mochi = useEnter(48, { y: 120, rotateY: -40, cfg: "bounce" });
  const pet = useEnter(56, { y: 120, rotateY: 40, cfg: "bounce" });
  const wave = Math.sin(frame / 4) * 9;

  return (
    <AbsoluteFill style={{ background: C.oat, overflow: "hidden" }}>
      <GradientMesh base={C.oat} blobs={[C.honeySoft, C.peachSoft, C.matchaSoft, C.taroSoft]} speed={1.3} />
      {/* L2 environment */}
      <AbsoluteFill style={{ opacity: ease(frame, 30, 60) * 0.6 }}>
        <svg width="100%" height="100%" viewBox="0 0 400 410" preserveAspectRatio="xMidYMax slice">
          <Bg uid="fin" />
        </svg>
      </AbsoluteFill>

      <Stage>
        <Blur on={frame < 50}>
          <CameraRig rx={3 - cam * 3} ry={Math.sin(frame / 60) * 2.5} scale={1 + cam * 0.04}>
            {/* aura behind logo */}
            <div style={{ position: "absolute", left: 610, top: -40, width: 700, opacity: ease(frame, 32, 60) * 0.85, transform: `scale(${1 + breathe(frame, 0.03, 10)})` }}>
              <svg viewBox="0 0 400 410" width={700}><Aura cy={205} uid="fa" /></svg>
            </div>

            {CONVERGE.map((c, i) => {
              const t = ease(frame, i * 2, 34, Easing.bezier(0.6, 0, 0.9, 0.4));
              const x = interpolate(t, [0, 1], [c.x, 960]);
              const y = interpolate(t, [0, 1], [c.y, 330]);
              return t < 1 ? (
                <div key={i} style={{ position: "absolute", left: x - 45, top: y - 45, transform: `scale(${1 - t * 0.8}) rotate(${t * 240}deg)`, opacity: 1 - t * 0.2 }}>{c.i}</div>
              ) : null;
            })}

            <At x={810} y={110} w={300} z={20}>
              <div style={{ ...logo.style, transform: `${logo.style.transform} translateY(${breathe(frame, 7, 14)}px)` }}>
                <div style={{ transform: "scale(2.5)", transformOrigin: "50% 0", display: "flex", justifyContent: "center" }}>
                  <BukuDompetLogo variant="mark" size="lg" />
                </div>
              </div>
            </At>

            <At x={1510} y={600} w={360} z={60}>
              <div style={mochi.style}>
                <div style={{ transform: `rotate(${wave * 0.5}deg) translateY(${-Math.abs(Math.sin(frame / 9)) * 22}px)`, transformOrigin: "50% 100%" }}>
                  <MochiCompanion stage={5} mood="happy" className="w-full" />
                </div>
              </div>
            </At>
            <At x={30} y={600} w={320} z={50}>
              <div style={pet.style}>
                <div style={{ transform: `translateY(${-Math.abs(Math.sin(frame / 9 + 1)) * 20}px)` }}>
                  <CustomizablePetAvatar species="red_panda" stage={5} mood="happy" className="w-full" />
                </div>
              </div>
            </At>

            <Burst at={34} x={960} y={330} count={40} life={64} spread={700} />
            {Array.from({ length: 10 }).map((_, i) => (
              <div key={i} style={{ position: "absolute", left: 300 + rnd(i) * 1300, top: 120 + rnd(i + 5) * 700, opacity: ease(frame, 40, 70) * (0.5 + 0.5 * Math.sin(frame / 7 + i)) }}>
                <Star size={22 + rnd(i + 2) * 26} color={i % 2 ? C.honey : C.peach} rot={frame * 1.5 + i * 40} />
              </div>
            ))}
          </CameraRig>
        </Blur>
      </Stage>

      {/* L4 typography + CTA */}
      <Caption x={330} y={440} w={1260} vy={1250}>
        <div style={{ textAlign: "center", background: "rgba(255,253,249,0.82)", borderRadius: 56, border: `3px solid ${C.ink}`, boxShadow: `0 8px 0 0 ${C.ink}`, padding: "10px 40px 26px" }}>
          <Kinetic words={["BukuDompet"]} size={166} align="center" start={42} color={C.ink} highlight={{ 0: "rgba(255,200,0,0.5)" }} />
          <div style={{ marginTop: 12 }}>
            <Kinetic words={tx(["Kelola", "Uang.", "Hidupkan", "Dunia", "Finansialmu."], ["Manage", "Money.", "Bring", "Your", "Finances", "Alive."])} size={54} align="center" start={62} stagger={4} family={FONT.body} weight={800} color={C.ink} gap={0.24} highlight={tx<Record<number, string>>({ 2: "rgba(88,204,2,0.4)" }, { 3: "rgba(88,204,2,0.4)" })} />
          </div>
        </div>
      </Caption>
      <Caption x={400} y={900} w={1120} vy={1500}>
        <div style={{ display: "flex", gap: 18, justifyContent: "center", flexWrap: "wrap" }}>
          {tx(["Catat & Biome", "Arcade Anak", "Panel Orang Tua", "Beranda Keluarga"], ["Log & Biome", "Kids Arcade", "Parent Panel", "Family Home"]).map((t, i) => {
            const e = useEnter(96 + i * 6, { y: 50, rotateX: -40, cfg: "bounce" });
            return <div key={t} style={e.style}><Chip bg={[C.honeySoft, C.taroSoft, C.matchaSoft, C.skySoft][i]} size={26}>{t}</Chip></div>;
          })}
        </div>
      </Caption>

      <AbsoluteFill style={{ background: "radial-gradient(circle, #FFFFFF, rgba(255,247,214,0.0) 70%)", opacity: flash }} />
      <PostGrade vignette={0.2} />
    </AbsoluteFill>
  );
};

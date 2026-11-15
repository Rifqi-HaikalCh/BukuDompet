import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { BIOME_REGIONS, GrowingResourceTree } from "@/components/illustrations/BiomeEnvironment";
import { MochiCompanion } from "@/components/illustrations/MochiCompanion";
import { CustomizablePetAvatar } from "@/components/illustrations/PetAvatarSystem";
import { CalendarStreakIcon, CoinRupiahIcon, FlameStreakIcon, IceShieldIcon } from "@/components/illustrations/CozyIcons";
import { C, FONT } from "../lib/theme";
import { breathe, clampOpts, ease, easeIO, rnd, useEnter } from "../lib/motion";
import { Blur, CameraRig, Caption, GradientMesh, PostGrade, Stage } from "../lib/Layers";
import { At, Burst, Card, Chip, Kinetic, Star } from "../lib/ui";
import { useTx } from "../lib/lang";
import { AdventurePath } from "../lib/AdventurePath";

const PB = 136; // frame at which the Adventure Path phase begins

const biome = BIOME_REGIONS[0];
const TREES = [
  { x: 180, y: 900, s: 3.2 }, { x: 560, y: 860, s: 2.6 }, { x: 980, y: 880, s: 3.0 }, { x: 1260, y: 850, s: 2.4 }, { x: 1560, y: 890, s: 3.1 }, { x: 1800, y: 860, s: 2.5 },
];

const BiomeBackdrop: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: "absolute", inset: 0 }}>
      <circle cx={1190} cy={330} r={100 + breathe(f, 6, 24)} fill="#FFF3A8" opacity={0.55} />
      <circle cx={1190} cy={330} r={58} fill={C.honey} stroke={C.ink} strokeWidth={5} />
      {[0, 1, 2, 3].map((i) => (
        <g key={i} transform={`translate(${((f * (0.5 + i * 0.25) + i * 520) % 2300) - 300} ${420 + i * 60})`} opacity={0.9}>
          {[[0, 0, 110, 34], [-50, -22, 52, 34], [46, -14, 58, 38]].map(([x, y, rx, ry], k) => (
            <ellipse key={k} cx={x} cy={y} rx={rx + 4} ry={ry + 4} fill={C.ink} />
          ))}
          {[[0, 0, 110, 34], [-50, -22, 52, 34], [46, -14, 58, 38]].map(([x, y, rx, ry], k) => (
            <ellipse key={k} cx={x} cy={y} rx={rx} ry={ry} fill="#fff" />
          ))}
        </g>
      ))}
      <path d="M0 700 Q300 600 620 690 T1240 670 T1920 700 V1080 H0Z" fill={biome.hillBack} stroke={C.ink} strokeWidth={5} />
      <path d="M0 840 Q420 770 860 840 T1920 830 V1080 H0Z" fill={biome.hillFront} stroke={C.ink} strokeWidth={5} />
      <rect x={0} y={960} width={1920} height={120} fill="#7ED63A" />
      <path d="M0 960 Q480 940 960 960 T1920 960" fill="none" stroke="#A8E86A" strokeWidth={6} />
      {Array.from({ length: 26 }).map((_, i) => (
        <g key={i} transform={`translate(${rnd(i) * 1900} ${975 + rnd(i + 3) * 80}) rotate(${Math.sin(f / 14 + i) * 8})`}>
          <path d="M0 0 V-26" stroke={C.matchaLip} strokeWidth={4} strokeLinecap="round" />
          <circle cx={0} cy={-30} r={8} fill={[C.peach, C.honey, C.taroSoft][i % 3]} stroke={C.ink} strokeWidth={2.5} />
        </g>
      ))}
    </svg>
  );
};

const Trees: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: "absolute", inset: 0, overflow: "visible" }}>
      {TREES.map((t, i) => {
        const start = 18 + i * 14;
        const level = (1 + Math.min(3, Math.max(0, Math.floor((f - start) / 24)))) as 1 | 2 | 3 | 4;
        const pop = ease(f, start, start + 16, Easing.out(Easing.back(2.2)));
        const lvlPop = 1 + Math.max(0, 1 - ((f - start) % 24) / 10) * 0.12 * (f >= start ? 1 : 0);
        return (
          <g key={i} opacity={pop} transform={`translate(${t.x} ${t.y}) scale(${lvlPop * (0.4 + 0.6 * pop)}) translate(${-t.x} ${-t.y})`}>
            <GrowingResourceTree x={t.x} y={t.y} scale={t.s} level={level} foliage={biome.treeFoliage} foliageLight={biome.treeFoliageLight} />
          </g>
        );
      })}
    </svg>
  );
};

export const Scene3Biome: React.FC = () => {
  const frame = useCurrentFrame();
  const tx = useTx();

  // pull-back + tilt-up camera
  const pb = easeIO(frame, 0, 120);
  const rx = -10 + pb * 14 + breathe(frame, 0.6, 40);
  const ry = 6 - pb * 9 + breathe(frame, 1, 50);
  const scale = 1.55 - pb * 0.55;
  const y = -110 + pb * 110;

  const hop = Math.abs(Math.sin(frame / 7)) * 70 * ease(frame, 40, 56);
  const mochi = useEnter(36, { y: 140, rotateX: -35, cfg: "bounce" });
  const pet = useEnter(52, { y: 140, rotateY: 40, cfg: "bounce" });
  const bubble = useEnter(86, { y: 30, scale: 0.5, cfg: "bounce", exitAt: 250 });
  const cal = useEnter(104, { y: 60, rotateY: -45, cfg: "heavy" });
  const shield = useEnter(132, { y: 80, rotateY: -45, cfg: "heavy" });

  return (
    <AbsoluteFill style={{ background: biome.bgTop, overflow: "hidden" }}>
      {/* L1 */}
      <GradientMesh base={biome.bgTop} blobs={["#EEF8FF", "#EFFBE6", C.honeySoft, "#DFF3FF"]} speed={1.2} />
      <AbsoluteFill style={{ opacity: 1 - ease(frame, 122, 142) }}>
      <Stage>
        <Blur on={frame < 130}>
          <CameraRig rx={rx} ry={ry} scale={scale} y={y} origin="50% 70%">
            {/* L2 environment (BiomeEnvironment trees on a living hill) */}
            <div style={{ position: "absolute", inset: 0, transform: "translateZ(-260px) scale(1.25)" }}><BiomeBackdrop /></div>
            <div style={{ position: "absolute", inset: 0, transform: "translateZ(-120px) scale(1.1)" }}><Trees /></div>

            {/* energy: a coin stream from the transaction flows into the trees */}
            {Array.from({ length: 10 }).map((_, i) => {
              const t = ease(frame, 4 + i * 4, 40 + i * 4);
              const x = interpolate(t, [0, 1], [1500, 200 + i * 150]);
              const yy = interpolate(t, [0, 1], [180, 780]) - Math.sin(t * Math.PI) * 220;
              return t > 0 && t < 1 ? <div key={i} style={{ position: "absolute", left: x, top: yy, transform: "translateZ(40px)" }}><CoinRupiahIcon size={46} /></div> : null;
            })}

            <At x={640} y={330 - hop} w={600} z={40}>
              <div style={mochi.style}><div style={{ transform: `rotate(${Math.sin(frame / 7) * 4}deg) scale(${1 + Math.sin(frame / 7 + 1.5) * 0.03})`, transformOrigin: "50% 100%" }}>
                <MochiCompanion stage={3} mood="happy" className="w-full" />
              </div></div>
            </At>
            <At x={120} y={520 - hop * 0.7} w={460} z={60}>
              <div style={pet.style}>
                <CustomizablePetAvatar species="red_panda" stage={4} mood="happy" />
              </div>
            </At>

            {/* PetSpeechBubble */}
            <At x={560} y={170} w={620} z={90}>
              <div style={bubble.style}>
                <Card bg={C.white} lip={C.ink} style={{ padding: "20px 30px", display: "flex", alignItems: "center", gap: 16, borderRadius: 34, position: "relative" }}>
                  <FlameStreakIcon size={64} animated />
                  <div style={{ fontFamily: FONT.display, fontWeight: 700, fontSize: 42, color: C.ink, lineHeight: 1.1 }}>{tx("Streak 14 Hari", "14-Day Streak")}<br />{tx("Terjaga!", "Kept Alive!")}</div>
                  <div style={{ position: "absolute", bottom: -26, left: 100, width: 40, height: 40, background: C.white, borderRight: `3px solid ${C.ink}`, borderBottom: `3px solid ${C.ink}`, transform: "rotate(45deg)" }} />
                </Card>
              </div>
            </At>

            {/* StreakCalendarModal — parallax layer */}
            <At x={1330} y={120} w={500} z={140}>
              <div style={cal.style}>
                <Card bg={C.white} lip={C.honeyLip} style={{ padding: "22px 26px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 14 }}>
                    <CalendarStreakIcon size={46} />
                    <div style={{ fontFamily: FONT.display, fontWeight: 700, fontSize: 32, color: C.ink }}>{tx("Kalender Streak", "Streak Calendar")}</div>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 10 }}>
                    {Array.from({ length: 14 }).map((_, i) => {
                      const on = frame > 112 + i * 3;
                      return (
                        <div key={i} style={{ aspectRatio: "1", borderRadius: 14, background: on ? C.honeySoft : C.vanilla, border: `3px solid ${on ? C.honeyLip : C.lipWarm}`, display: "grid", placeItems: "center", transform: `scale(${on ? 1 + Math.max(0, 1 - (frame - 112 - i * 3) / 8) * 0.25 : 1})` }}>
                          {on && <FlameStreakIcon size={30} />}
                        </div>
                      );
                    })}
                  </div>
                </Card>
              </div>
            </At>

            {/* ShieldShop — deeper parallax layer */}
            <At x={1400} y={600} w={440} z={200}>
              <div style={shield.style}>
                <Card bg={C.skySoft} lip={C.skyLip} style={{ padding: "22px 26px", display: "flex", alignItems: "center", gap: 20 }}>
                  <div style={{ transform: `translateY(${breathe(frame, 6, 12)}px)` }}><IceShieldIcon size={92} animated /></div>
                  <div>
                    <div style={{ fontFamily: FONT.display, fontWeight: 700, fontSize: 34, color: C.ink }}>{tx("Perisai Streak", "Streak Shield")}</div>
                    <Chip bg={C.white} size={24} style={{ marginTop: 8 }}>{tx("x2 aktif", "x2 active")} 🛡️</Chip>
                  </div>
                </Card>
              </div>
            </At>

            {/* GamificationFX */}
            <Burst at={20} x={960} y={620} count={30} life={60} spread={520} />
            <Burst at={90} x={900} y={420} count={24} colors={[C.honey, C.peach, C.taro]} life={50} />
            <Burst at={132} x={1600} y={720} count={18} colors={[C.sky, C.skySoft, C.white]} life={46} />
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} style={{ position: "absolute", left: 200 + rnd(i) * 1500, top: 300 + rnd(i + 7) * 500 + breathe(frame, 16, 18, i * 11), opacity: 0.5 + 0.5 * Math.sin(frame / 8 + i), transform: "translateZ(100px)" }}>
                <Star size={26 + rnd(i + 4) * 22} color={i % 2 ? C.honey : C.sky} rot={frame * 2 + i * 40} />
              </div>
            ))}
          </CameraRig>
        </Blur>
      </Stage>
      </AbsoluteFill>
      <AdventurePath f={frame - PB} tx={tx} opacity={ease(frame, 126, 146)} />

      {/* L4 */}
      <Caption x={100} y={70} w={1150} vy={190}>
        <Kinetic words={tx(["Rajin", "catat,", "biome-mu", "tumbuh!"], ["Keep", "logging,", "your", "biome", "grows!"])} size={88} start={8} color={C.ink} highlight={tx<Record<number, string>>({ 3: "rgba(88,204,2,0.45)" }, { 4: "rgba(88,204,2,0.45)" })} exitAt={118} />
      </Caption>
      <Caption x={100} y={34} w={1250} vy={190}>
        <Kinetic words={tx(["Makin", "jauh", "melangkah,", "makin", "banyak", "hadiah!"], ["Walk", "further,", "unlock", "more", "rewards!"])} size={80} start={PB + 14} color={C.ink} highlight={tx<Record<number, string>>({ 5: "rgba(255,200,0,0.6)" }, { 4: "rgba(255,200,0,0.6)" })} exitAt={PB + 205} />
      </Caption>
      <PostGrade vignette={0.22} />
    </AbsoluteFill>
  );
};

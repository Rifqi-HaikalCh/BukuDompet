import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { InspectorSakuOwl } from "@/components/illustrations/DetectiveAndStoryAssets";
import { C, FONT } from "../lib/theme";
import { breathe, clampOpts, ease, easeIO, rnd, useEnter } from "../lib/motion";
import { Blur, CameraRig, Caption, GradientMesh, PostGrade, Stage } from "../lib/Layers";
import { At, Card, Chip, Kinetic, Receipt } from "../lib/ui";
import { useTx } from "../lib/lang";

/** Cold-ambience snowfall (deterministic port of ui/ColdAmbience.tsx). */
const Snow: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {Array.from({ length: 34 }).map((_, i) => {
        const size = 5 + rnd(i + 3) * 10;
        const speed = 1.6 + rnd(i + 9) * 2.6;
        const y = ((f * speed + rnd(i) * 1300) % 1180) - 50;
        const x = rnd(i + 5) * 1920 + Math.sin(f / 26 + i) * 40;
        return <div key={i} style={{ position: "absolute", left: x, top: y, width: size, height: size, borderRadius: "50%", background: "#fff", opacity: 0.55 + rnd(i + 1) * 0.4 }} />;
      })}
    </AbsoluteFill>
  );
};

const RECEIPTS = [
  { t: "KOPI KENANGAN", l: [["Es Kopi Susu", "28.000"], ["Croissant", "32.000"]], tot: "60.000", x: 90, y: 520, z: -380, r: -9 },
  { t: "MINIMARKET 24", l: [["Boba Brown", "26.000"], ["Snack x3", "41.000"]], tot: "67.000", x: 1480, y: 140, z: -260, r: 8 },
  { t: "GOFOOD", l: [["Ayam Geprek", "35.000"], ["Ongkir", "12.000"]], tot: "47.000", x: 640, y: 640, z: 120, r: -5 },
  { t: "SHOPEE", l: [["Casing HP", "49.000"], ["Admin", "1.500"]], tot: "50.500", x: 1560, y: 600, z: -120, r: 10 },
  { t: "WARUNG PAK DE", l: [["Gorengan", "15.000"], ["Es Teh", "6.000"]], tot: "21.000", x: 330, y: 230, z: -520, r: 6 },
  { t: "TRANSPORT", l: [["Ojek Online", "22.000"], ["Tip", "3.000"]], tot: "25.000", x: 1180, y: 720, z: 220, r: -7 },
  { t: "KOPI SORE", l: [["Latte", "30.000"], ["Donat", "18.000"]], tot: "48.000", x: 900, y: 90, z: -700, r: -4 },
];

const Magnifier: React.FC<{ s: number }> = ({ s }) => (
  <svg width={420 * s} height={420 * s} viewBox="0 0 420 420" style={{ overflow: "visible" }}>
    <line x1={268} y1={268} x2={380} y2={380} stroke={C.ink} strokeWidth={34} strokeLinecap="round" />
    <line x1={268} y1={268} x2={380} y2={380} stroke="#D99A5B" strokeWidth={20} strokeLinecap="round" />
    <circle cx={170} cy={170} r={135} fill="rgba(255,255,255,0.28)" stroke={C.ink} strokeWidth={16} />
    <circle cx={170} cy={170} r={135} fill="none" stroke={C.honey} strokeWidth={7} />
    <path d="M85 130 A100 100 0 0 1 150 80" stroke="#fff" strokeWidth={12} strokeLinecap="round" fill="none" opacity={0.85} />
  </svg>
);

const VaultDoor: React.FC<{ open: number; wheel: number }> = ({ open, wheel }) => {
  const spokes = Array.from({ length: 6 });
  return (
    <svg width={720} height={720} viewBox="0 0 720 720" style={{ overflow: "visible" }}>
      <defs>
        <radialGradient id="vglow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFF7D6" />
          <stop offset="60%" stopColor="#FFE27A" />
          <stop offset="100%" stopColor="#FFC800" />
        </radialGradient>
      </defs>
      <rect x={30} y={30} width={660} height={660} rx={70} fill="#B9C9D4" stroke={C.ink} strokeWidth={10} />
      <rect x={70} y={70} width={580} height={580} rx={48} fill="url(#vglow)" stroke={C.ink} strokeWidth={8} />
      <g transform={`translate(${360 - open * 250} 360)`}>
        <g transform={`scale(${1 - open * 0.92} 1)`}>
          <circle cx={0} cy={0} r={250} fill="#8FA5B4" stroke={C.ink} strokeWidth={10} />
          <circle cx={0} cy={0} r={205} fill="#B9C9D4" stroke={C.ink} strokeWidth={6} />
          {Array.from({ length: 12 }).map((_, i) => (
            <circle key={i} cx={Math.cos((i / 12) * Math.PI * 2) * 228} cy={Math.sin((i / 12) * Math.PI * 2) * 228} r={9} fill={C.honey} stroke={C.ink} strokeWidth={3} />
          ))}
          <g transform={`rotate(${wheel})`}>
            {spokes.map((_, i) => (
              <line key={i} x1={0} y1={0} x2={Math.cos((i / 6) * Math.PI * 2) * 150} y2={Math.sin((i / 6) * Math.PI * 2) * 150} stroke={C.ink} strokeWidth={22} strokeLinecap="round" />
            ))}
            {spokes.map((_, i) => (
              <circle key={i} cx={Math.cos((i / 6) * Math.PI * 2) * 150} cy={Math.sin((i / 6) * Math.PI * 2) * 150} r={20} fill={C.honey} stroke={C.ink} strokeWidth={5} />
            ))}
            <circle cx={0} cy={0} r={52} fill={C.honey} stroke={C.ink} strokeWidth={8} />
          </g>
        </g>
      </g>
    </svg>
  );
};

export const Scene1Mystery: React.FC = () => {
  const frame = useCurrentFrame();
  const tx = useTx();

  // camera: slow cold drift, then dolly-zoom through the vault
  const drift = easeIO(frame, 0, 130);
  const dolly = ease(frame, 128, 190, Easing.bezier(0.7, 0, 0.9, 0.4));
  const rx = 4 - drift * 5 + dolly * 0;
  const ry = -6 + drift * 10;
  const scale = 1 + drift * 0.07 + dolly * 5.5;
  const tz = dolly * -240;

  const lens = interpolate(
    frame,
    [14, 44, 70, 96, 120],
    [0, 1, 2, 3, 4],
    { ...clampOpts },
  );
  const pts = [
    { x: -260, y: 880 }, { x: 520, y: 470 }, { x: 900, y: 760 }, { x: 1010, y: 520 }, { x: 1010, y: 520 },
  ];
  const seg = Math.min(3, Math.floor(lens));
  const k = Easing.bezier(0.45, 0, 0.2, 1)(lens - seg);
  const mx = pts[seg].x + (pts[seg + 1].x - pts[seg].x) * k;
  const my = pts[seg].y + (pts[seg + 1].y - pts[seg].y) * k;
  const mS = 1 + ease(frame, 78, 100) * 0.35;

  const card = useEnter(66, { y: 40, rotateX: -20, cfg: "bounce", exitAt: 122 });
  const owl = useEnter(30, { y: 80, rotateY: 20, exitAt: 124 });
  const vaultIn = useEnter(112, { y: 0, scale: 0.4, rotateX: 0, cfg: "heavy" });
  const open = ease(frame, 150, 176, Easing.bezier(0.5, 0, 0.2, 1));
  const wheel = -ease(frame, 140, 168) * 300;
  const shake = frame > 138 && frame < 152 ? Math.sin(frame * 3) * 3 : 0;
  const fadeUi = 1 - ease(frame, 118, 132);

  return (
    <AbsoluteFill style={{ background: C.ice, overflow: "hidden" }}>
      {/* L1 background — cold drifting mesh */}
      <GradientMesh base={C.ice} blobs={["#D6E8F5", "#F3F7FB", "#C9DCEA", "#E4EEF6"]} />
      {/* L2 environment — snow + frost haze */}
      <Snow />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 100%, rgba(255,255,255,0.7), transparent 55%)", opacity: 0.8 }} />

      <Stage>
        <Blur on={dolly > 0}>
          {/* L3 hero in camera rig */}
          <CameraRig rx={rx} ry={ry} scale={scale} tz={tz} origin="52% 52%">
            <div style={{ position: "absolute", inset: 0, transformStyle: "preserve-3d", opacity: fadeUi }}>
              {RECEIPTS.map((r, i) => {
                const e = useEnter(4 + i * 5, { y: 120, rotateX: -50, cfg: "soft" });
                const dofBlur = Math.abs(r.z - 40) / 150;
                const bob = breathe(frame, 14, 22, i * 9);
                return (
                  <div key={i} style={{ position: "absolute", left: r.x, top: r.y + bob, transformStyle: "preserve-3d", filter: `blur(${dofBlur.toFixed(2)}px)`, ...e.style, transform: `translateZ(${r.z}px) rotateZ(${r.r + breathe(frame, 2.2, 30, i * 7)}deg) ${e.style.transform}` }}>
                    <Receipt cold title={r.t} lines={r.l as [string, string][]} total={r.tot} />
                  </div>
                );
              })}

              {/* highlighted unexpected spend */}
              <At x={640} y={400} w={820} z={5}>
                <div style={card.style}>
                  <Card bg={C.white} lip={C.berryLip} style={{ padding: "34px 44px", borderColor: C.ink }}>
                    <div style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 100, color: C.berryLip, letterSpacing: -2 }}>-Rp 450.000</div>
                    <Chip bg={C.peachSoft} size={30} style={{ marginTop: 10 }}>☕ {tx("Kopi & Jajan Tak Terduga", "Surprise coffee & snacks")}</Chip>
                  </Card>
                </div>
              </At>

              {/* detective owl */}
              <At x={90} y={640} w={330} z={8}>
                <div style={{ ...owl.style, transform: `${owl.style.transform} translateY(${breathe(frame, 8, 14)}px)` }}>
                  <InspectorSakuOwl mood="warning" />
                </div>
              </At>
            </div>

            {/* magnifying glass sweeping the screen */}
            <div style={{ position: "absolute", left: mx - 170 * mS, top: my - 170 * mS, opacity: fadeUi, transform: `rotate(${breathe(frame, 4, 12)}deg)`, zIndex: 20 }}>
              <Magnifier s={mS} />
            </div>

            {/* the vault door the camera dollies into */}
            <At x={600} y={180} w={720} z={30}>
              <div style={{ ...vaultIn.style, transform: `${vaultIn.style.transform} translate(${shake}px, ${-shake}px)` }}>
                <VaultDoor open={open} wheel={wheel} />
              </div>
            </At>
          </CameraRig>
        </Blur>
      </Stage>

      {/* L4 kinetic typography */}
      <Caption x={110} y={96} w={1250} vy={150}>
        <Kinetic words={tx(["Uang", "Habis", "Tanpa", "Jejak?"], ["Money", "Gone,", "No", "Trace?"])} size={132} color={C.iceInk} start={10} highlight={{ 2: "rgba(255,139,123,0.55)", 3: "rgba(255,200,0,0.55)" }} exitAt={116} />
      </Caption>

      {/* flash as the vault opens */}
      <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 50%, #FFF7D6, #FFE27A 60%, #FFC800)", opacity: ease(frame, 168, 190) }} />
      {/* L5 post */}
      <PostGrade cold vignette={0.34} />
    </AbsoluteFill>
  );
};

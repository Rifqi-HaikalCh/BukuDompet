import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { InspectorSakuOwl, PiggyVaultIllustration } from "@/components/illustrations/DetectiveAndStoryAssets";
import { CheckBadgeIcon, DetectiveRadarIcon, IceShieldIcon, WarningSirenIcon } from "@/components/illustrations/CozyIcons";
import { C, FONT } from "../lib/theme";
import { breathe, clampOpts, ease, easeIO, rnd, useEnter } from "../lib/motion";
import { Blur, CameraRig, Caption, GradientMesh, PostGrade, Stage } from "../lib/Layers";
import { At, Bar, Burst, Card, Chip, Kinetic } from "../lib/ui";
import { useMoney, useTx } from "../lib/lang";


export const Scene4Detective: React.FC = () => {
  const frame = useCurrentFrame();
  const tx = useTx();
  const money = useMoney();
  const ROWS = [
    { t: "Kopi Kenangan", s: tx("6× minggu ini", "6× this week"), a: 180000, flag: true },
    { t: tx("Top-up game", "Game top-up"), s: tx("4× tengah malam", "4× at midnight"), a: 120000, flag: true },
    { t: tx("Makan siang kantin", "Canteen lunch"), s: tx("rutin", "regular"), a: 95000, flag: false },
    { t: tx("Langganan streaming", "Streaming plan"), s: tx("bulanan", "monthly"), a: 54000, flag: false },
    { t: tx("Ojek online", "Ride-hailing"), s: tx("rutin", "regular"), a: 66000, flag: false },
  ];

  const pan = easeIO(frame, 90, 140);
  const rx = 6 - pan * 4 + breathe(frame, 0.5, 40);
  const ry = -8 + pan * 10 + breathe(frame, 0.8, 55);
  const x = 70 - pan * 70;
  const scale = 1.02 + pan * 0.05;

  const scan = interpolate(frame, [18, 92], [0, 1], { ...clampOpts, easing: Easing.bezier(0.45, 0, 0.55, 1) });
  const folder = useEnter(0, { y: 90, rotateX: -35, rotateY: 22, cfg: "heavy" });
  const owl = useEnter(30, { y: 80, rotateY: -30, cfg: "bounce" });
  const budget = useEnter(96, { y: 70, rotateY: -30, cfg: "heavy" });
  const vault = useEnter(112, { y: 70, rotateY: -30, cfg: "heavy" });

  const protectedP = ease(frame, 130, 146);
  const warn = 1 - protectedP;
  const barVal = interpolate(frame, [100, 128, 160], [0.58, 0.94, 0.52], { ...clampOpts, easing: Easing.bezier(0.3, 0, 0.2, 1) });
  const saved = interpolate(frame, [138, 190], [0.4, 0.82], { ...clampOpts, easing: Easing.bezier(0.2, 0.9, 0.3, 1) });
  const glow = ease(frame, 150, 170) * (0.6 + 0.4 * Math.sin(frame / 6));

  return (
    <AbsoluteFill style={{ background: C.vanilla, overflow: "hidden" }}>
      <GradientMesh base={C.vanilla} blobs={[C.honeySoft, C.taroSoft, C.peachSoft, C.skySoft]} speed={0.8} />
      {/* L2 investigation dust + light beam */}
      <AbsoluteFill style={{ background: "linear-gradient(105deg, rgba(255,247,214,0.85) 0%, transparent 42%)", opacity: 0.8 }} />
      <AbsoluteFill>
        {Array.from({ length: 26 }).map((_, i) => (
          <div key={i} style={{ position: "absolute", left: (rnd(i) * 1920 + frame * (0.3 + rnd(i + 2))) % 1920, top: (rnd(i + 5) * 1080 + Math.sin(frame / 30 + i) * 30), width: 6, height: 6, borderRadius: "50%", background: C.honey, opacity: 0.55 }} />
        ))}
      </AbsoluteFill>

      <Stage>
        <Blur on={pan > 0 && pan < 1}>
          <CameraRig rx={rx} ry={ry} x={x} scale={scale}>
            {/* DetectiveInvestigation folder */}
            <At x={110} y={230} w={900}>
              <div style={folder.style}>
                <div style={{ position: "absolute", top: -48, left: 30, background: C.honey, border: `3px solid ${C.ink}`, borderBottom: "none", borderRadius: "22px 22px 0 0", padding: "8px 30px", fontFamily: FONT.display, fontWeight: 700, fontSize: 28, color: C.ink }}>{tx("BERKAS", "CASE")} #0914</div>
                <Card bg={C.white} lip={C.honeyLip} style={{ padding: "26px 30px", position: "relative", overflow: "hidden", borderTopLeftRadius: 8 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 18 }}>
                    <div style={{ transform: `rotate(${Math.sin(frame / 10) * 14}deg)` }}><DetectiveRadarIcon size={62} animated /></div>
                    <div style={{ fontFamily: FONT.display, fontWeight: 700, fontSize: 38, color: C.ink }}>Spending Detective · {tx("Pemindaian Pola", "Pattern Scan")}</div>
                  </div>
                  <div style={{ display: "grid", gap: 14 }}>
                    {ROWS.map((r, i) => {
                      const hit = scan * ROWS.length > i + 0.5;
                      const flagged = r.flag && hit;
                      const pulse = flagged ? 1 + Math.max(0, 1 - (frame - (18 + ((i + 0.5) / ROWS.length) * 74)) / 10) * 0.05 : 1;
                      return (
                        <div key={i} style={{ display: "flex", alignItems: "center", gap: 16, padding: "14px 20px", borderRadius: 20, border: `3px solid ${flagged ? C.berryLip : C.ink}`, background: flagged ? C.berrySoft : C.vanilla, transform: `scale(${pulse})` }}>
                          <div style={{ flex: 1 }}>
                            <div style={{ fontFamily: FONT.body, fontWeight: 800, fontSize: 30, color: C.ink }}>{r.t}</div>
                            <div style={{ fontFamily: FONT.body, fontWeight: 700, fontSize: 22, color: flagged ? C.berryLip : C.mocha }}>{flagged ? `⚠ ${tx("bocor halus", "small leak")} · ${r.s}` : r.s}</div>
                          </div>
                          <div style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 30, color: flagged ? C.berryLip : C.ink }}>{money(r.a)}</div>
                        </div>
                      );
                    })}
                  </div>
                  {/* radar scan line */}
                  <div style={{ position: "absolute", left: 0, right: 0, top: 90 + scan * 470, height: 8, background: C.sky, boxShadow: `0 0 0 3px ${C.ink}33, 0 -30px 60px rgba(56,182,255,0.45)`, opacity: scan > 0 && scan < 1 ? 1 : 0 }} />
                </Card>
              </div>
            </At>

            <At x={1010} y={520} w={340} z={50}>
              <div style={{ ...owl.style, transform: `${owl.style.transform} translateY(${breathe(frame, 8, 14)}px)` }}>
                <InspectorSakuOwl mood={protectedP > 0.5 ? "proud" : "warning"} />
              </div>
            </At>

            {/* SpendGuards + FinanceHabitCards */}
            <At x={1360} y={150} w={520} z={90}>
              <div style={budget.style}>
                <Card bg={protectedP > 0.5 ? C.matchaSoft : C.peachSoft} lip={protectedP > 0.5 ? C.matchaLip : C.peachLip} style={{ padding: "22px 26px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 14 }}>
                    {protectedP > 0.5 ? <IceShieldIcon size={58} animated /> : <WarningSirenIcon size={58} animated />}
                    <div>
                      <div style={{ fontFamily: FONT.display, fontWeight: 700, fontSize: 32, color: C.ink }}>{tx("Anggaran Jajan", "Snack Budget")}</div>
                      <Chip bg={protectedP > 0.5 ? C.matcha : C.honey} color={protectedP > 0.5 ? C.white : C.ink} size={22} style={{ transform: `scale(${1 + Math.max(0, 1 - Math.abs(frame - 138) / 8) * 0.2})` }}>
                        {protectedP > 0.5 ? "PROTECTED ✓" : "WARNING"}
                      </Chip>
                    </div>
                  </div>
                  <Bar value={barVal} color={protectedP > 0.5 ? C.matcha : C.peach} h={34} />
                  <div style={{ display: "flex", justifyContent: "space-between", fontFamily: FONT.mono, fontWeight: 700, fontSize: 22, color: C.ink, marginTop: 10 }}>
                    <span>{Math.round(barVal * 100)}% {tx("terpakai", "used")}</span><span>{tx("batas", "limit")} {money(600000)}</span>
                  </div>
                </Card>
              </div>
            </At>

            {/* SavingsVaultModal */}
            <At x={1400} y={520} w={470} z={150}>
              <div style={vault.style}>
                <Card bg={C.white} lip={C.honeyLip} style={{ padding: "20px 26px", textAlign: "center", boxShadow: `0 8px 0 0 ${C.ink}, 0 0 ${60 * glow}px ${20 * glow}px rgba(255,200,0,${0.55 * glow})` }}>
                  <div style={{ width: 230, margin: "0 auto" }}>
                    <PiggyVaultIllustration progressPercent={Math.round(saved * 100)} isShaking={frame > 150 && frame < 168} />
                  </div>
                  <div style={{ fontFamily: FONT.display, fontWeight: 700, fontSize: 30, color: C.ink }}>{tx("Brankas Tabungan", "Savings Vault")}</div>
                  <Chip bg={C.honeySoft} size={26} style={{ marginTop: 8, transform: `scale(${1 + glow * 0.06})` }}>+{money(180000)} {tx("terselamatkan", "saved")}</Chip>
                </Card>
              </div>
            </At>
            <Burst at={142} x={1640} y={400} count={20} colors={[C.matcha, C.honey, C.white]} life={44} />
            <Burst at={156} x={1630} y={640} count={22} life={50} />
          </CameraRig>
        </Blur>
      </Stage>

      <Caption x={110} y={50} w={1700} vy={190}>
        <Kinetic words={tx(["Kebocoran", "halus?", "Detektif", "tahu."], ["Tiny", "leaks?", "The", "Detective", "knows."])} size={80} start={6} highlight={tx<Record<number, string>>({ 1: "rgba(255,75,75,0.35)", 3: "rgba(88,204,2,0.45)" }, { 1: "rgba(255,75,75,0.35)", 4: "rgba(88,204,2,0.45)" })} exitAt={222} />
      </Caption>
      <PostGrade />
    </AbsoluteFill>
  );
};

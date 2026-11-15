import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { CatFoodIcon, CatShoppingIcon, CatTransportIcon, CoinRupiahIcon, PlusRecordIcon, XpStarIcon } from "@/components/illustrations/CozyIcons";
import { C, FONT } from "../lib/theme";
import { breathe, clampOpts, ease, easeIO, rnd, useEnter } from "../lib/motion";
import { useMoney, useTx } from "../lib/lang";
import { Blur, CameraRig, Caption, GradientMesh, PostGrade, Stage } from "../lib/Layers";
import { At, Bar, Burst, Card, Chip, Cursor, Kinetic, Toast } from "../lib/ui";

const WalletArt: React.FC<{ size?: number }> = ({ size = 120 }) => (
  <svg width={size} height={size} viewBox="0 0 120 120" style={{ overflow: "visible" }}>
    <rect x={10} y={30} width={96} height={72} rx={16} fill="#D99A5B" stroke={C.ink} strokeWidth={5} />
    <rect x={14} y={22} width={84} height={30} rx={12} fill="#EBB67A" stroke={C.ink} strokeWidth={5} />
    <rect x={64} y={56} width={50} height={30} rx={14} fill={C.honey} stroke={C.ink} strokeWidth={5} />
    <circle cx={86} cy={71} r={6} fill={C.white} stroke={C.ink} strokeWidth={3} />
    <path d="M30 40h24" stroke={C.white} strokeWidth={5} strokeLinecap="round" opacity={0.6} />
  </svg>
);

const Row: React.FC<{ icon: React.ReactNode; t: string; s: string; a: string; neg?: boolean; style?: React.CSSProperties }> = ({ icon, t, s, a, neg, style }) => (
  <div style={{ display: "flex", alignItems: "center", gap: 18, padding: "14px 18px", background: C.vanilla, borderRadius: 20, border: `3px solid ${C.ink}`, ...style }}>
    {icon}
    <div style={{ flex: 1 }}>
      <div style={{ fontFamily: FONT.body, fontWeight: 800, fontSize: 28, color: C.ink }}>{t}</div>
      <div style={{ fontFamily: FONT.body, fontWeight: 700, fontSize: 21, color: C.mocha }}>{s}</div>
    </div>
    <div style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 28, color: neg ? C.peachLip : C.matchaLip }}>{a}</div>
  </div>
);

export const Scene2Ledger: React.FC = () => {
  const frame = useCurrentFrame();
  const tx = useTx();
  const money = useMoney();

  // camera: isometric pan → push-in on the drawer → settle for the reward
  const iso = 1 - easeIO(frame, 40, 72);
  const push = easeIO(frame, 50, 84) - easeIO(frame, 168, 205) * 0.6;
  const rx = 12 * iso + 3 * (1 - iso);
  const ry = -15 * iso + -3 * (1 - iso) + breathe(frame, 0.8, 40);
  const reveal = 1 - ease(frame, 0, 30, Easing.bezier(0.2, 0.7, 0.2, 1));
  const scale = 1 + push * 0.14 + reveal * 0.35;

  const panel = useEnter(2, { y: 90, rotateX: -35, rotateY: 25, cfg: "heavy" });
  const drawerP = ease(frame, 54, 76, Easing.bezier(0.2, 1.2, 0.3, 1));
  const drawerY = (1 - drawerP) * 640;
  const fab = 1 + Math.sin(frame / 7) * 0.025 + (frame >= 52 && frame < 58 ? -0.08 : 0);

  const typed = Math.max(0, Math.min(5, Math.floor((frame - 104) / 6)));
  const digits = "25000".slice(0, typed);
  const shown = digits ? Number(digits).toLocaleString("id-ID") : "";
  const caret = Math.floor(frame / 8) % 2 === 0;
  const chipSel = frame >= 96;
  const saved = frame >= 150;
  const bal = Math.round(interpolate(frame, [152, 176], [2350000, 2325000], { ...clampOpts, easing: Easing.bezier(0.2, 0.8, 0.2, 1) }));
  const xp = interpolate(frame, [152, 182], [0.42, 0.68], { ...clampOpts, easing: Easing.bezier(0.2, 0.9, 0.3, 1) });
  const drawerOut = ease(frame, 160, 178);

  return (
    <AbsoluteFill style={{ background: C.oat, overflow: "hidden" }}>
      {/* L1 warm mesh */}
      <GradientMesh base={C.oat} blobs={[C.honeySoft, C.peachSoft, C.matchaSoft, C.skySoft]} />
      {/* L2 floating cozy particles */}
      <AbsoluteFill>
        {Array.from({ length: 22 }).map((_, i) => {
          const x = rnd(i) * 1920;
          const y = 1080 - ((frame * (0.6 + rnd(i + 4) * 1.2) + rnd(i + 8) * 1200) % 1200) + 60;
          return <div key={i} style={{ position: "absolute", left: x + Math.sin(frame / 30 + i) * 24, top: y, width: 14 + rnd(i + 2) * 22, height: 14 + rnd(i + 2) * 22, borderRadius: "50%", background: [C.honey, C.peach, C.matcha, C.sky][i % 4], opacity: 0.35, border: `2px solid ${C.ink}33` }} />;
        })}
      </AbsoluteFill>

      <Stage>
        <Blur on={frame < 90}>
          <CameraRig rx={rx} ry={ry} scale={scale} origin="35% 55%">
            <At x={200} y={130} w={800}>
              <div style={panel.style}>
                <Card bg={C.white} lip={C.lipWarm} style={{ position: "relative", height: 820, overflow: "hidden", padding: 36, boxShadow: `0 10px 0 0 ${C.ink}` }}>
                  {/* WalletHub header */}
                  <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
                    <div style={{ transform: `translateY(${breathe(frame, 6, 12)}px) rotate(${breathe(frame, 3, 18)}deg)` }}><WalletArt /></div>
                    <div>
                      <div style={{ fontFamily: FONT.body, fontWeight: 800, fontSize: 26, color: C.mocha }}>{tx("Dompet Utama", "Main Wallet")}</div>
                      <div style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 62, color: C.ink }}>{money(frame < 152 ? 2350000 : bal)}</div>
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 16, margin: "26px 0" }}>
                    {[[tx("Tunai", "Cash"), C.matchaSoft, "💵"], [tx("Rekening", "Bank"), C.skySoft, "🏦"], ["E-Wallet", C.taroSoft, "📱"]].map(([n, bg, e], i) => {
                      const en = useEnter(10 + i * 5, { y: 40, rotateX: -30, cfg: "bounce" });
                      return (
                        <div key={n} style={{ flex: 1, ...en.style }}>
                          <Card bg={bg} lip={C.ink} style={{ padding: "16px 18px", borderRadius: 22 }}>
                            <div style={{ fontSize: 36 }}>{e}</div>
                            <div style={{ fontFamily: FONT.body, fontWeight: 800, fontSize: 24, color: C.ink }}>{n}</div>
                          </Card>
                        </div>
                      );
                    })}
                  </div>
                  <div style={{ fontFamily: FONT.display, fontWeight: 700, fontSize: 30, color: C.ink, marginBottom: 14 }}>{tx("Aktivitas terbaru", "Recent activity")}</div>
                  <div style={{ display: "grid", gap: 14 }}>
                    <Row icon={<CatTransportIcon size={52} />} t={tx("Ojek ke kampus", "Ride to campus")} s={tx("Transport · kemarin", "Transport · yesterday")} a={`-${money(18000)}`} neg />
                    <Row icon={<CatShoppingIcon size={52} />} t={tx("Alat tulis", "Stationery")} s={tx("Belanja · kemarin", "Shopping · yesterday")} a={`-${money(32000)}`} neg />
                    {saved && <Row icon={<CatFoodIcon size={52} />} t={tx("Kopi susu", "Milk coffee")} s={tx("Makan · baru saja", "Food · just now")} a={`-${money(25000)}`} neg style={{ borderColor: C.matcha, background: C.matchaSoft }} />}
                  </div>

                  {/* FAB */}
                  <div style={{ position: "absolute", left: 0, right: 0, bottom: 34, display: "flex", justifyContent: "center", opacity: 1 - drawerP }}>
                    <div style={{ transform: `scale(${fab})`, background: C.matcha, border: `3px solid ${C.ink}`, borderBottomWidth: 8, borderRadius: 26, padding: "16px 40px", display: "flex", alignItems: "center", gap: 14, fontFamily: FONT.display, fontWeight: 700, fontSize: 38, color: C.white }}>
                      <PlusRecordIcon size={46} /> {tx("Catat", "Log")}
                    </div>
                  </div>

                  {/* TransactionDrawer + MoneyInput */}
                  <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 600, transform: `translateY(${drawerY + drawerOut * 700}px)`, background: C.oat, borderTop: `3px solid ${C.ink}`, borderRadius: "36px 36px 0 0", padding: "26px 36px" }}>
                    <div style={{ width: 90, height: 8, borderRadius: 8, background: C.lipWarm, margin: "0 auto 18px" }} />
                    <div style={{ fontFamily: FONT.display, fontWeight: 700, fontSize: 38, color: C.ink }}>{tx("Catat Pengeluaran", "Log Expense")}</div>
                    <div style={{ display: "flex", gap: 12, margin: "18px 0" }}>
                      {[[tx("Makan", "Food"), <CatFoodIcon key="a" size={38} />], ["Transport", <CatTransportIcon key="b" size={38} />], [tx("Belanja", "Shopping"), <CatShoppingIcon key="c" size={38} />]].map(([n, ic], i) => (
                        <Chip key={String(n)} bg={i === 0 && chipSel ? C.matchaSoft : C.white} size={26} style={{ borderColor: i === 0 && chipSel ? C.matchaLip : C.ink, transform: `scale(${i === 0 && frame >= 96 && frame < 104 ? 1.1 : 1})` }}>{ic} {n}</Chip>
                      ))}
                    </div>
                    <div style={{ background: C.white, border: `3px solid ${C.ink}`, borderRadius: 24, padding: "18px 26px", display: "flex", alignItems: "baseline", gap: 14 }}>
                      <span style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 40, color: C.mocha }}>Rp</span>
                      <span style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 84, color: C.ink, minHeight: 100 }}>{shown}{caret && !saved ? "|" : ""}</span>
                    </div>
                    <div style={{ fontFamily: FONT.body, fontWeight: 700, fontSize: 24, color: C.mocha, margin: "14px 4px 18px" }}>{tx("Catatan: Kopi susu ☕", "Note: Milk coffee ☕")}</div>
                    <div style={{ background: C.matcha, border: `3px solid ${C.ink}`, borderBottomWidth: 8, borderRadius: 24, padding: "16px 0", textAlign: "center", fontFamily: FONT.display, fontWeight: 700, fontSize: 40, color: C.white, transform: `scale(${frame >= 150 && frame < 156 ? 0.95 : 1})` }}>{tx("Simpan", "Save")}</div>
                  </div>
                </Card>
              </div>
            </At>

            {/* XP reward card to the right */}
            <At x={1090} y={780} w={600}>
              {(() => {
                const e = useEnter(150, { y: 60, rotateY: -30, cfg: "bounce" });
                return (
                  <div style={e.style}>
                    <Card bg={C.skySoft} lip={C.skyLip} style={{ padding: "22px 28px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 14 }}>
                        <XpStarIcon size={56} />
                        <div style={{ fontFamily: FONT.display, fontWeight: 700, fontSize: 36, color: C.ink }}>Level 7 · {tx("Petualang Hemat", "Thrifty Explorer")}</div>
                      </div>
                      <Bar value={xp} color={C.sky} h={34} />
                      {frame >= 156 && <Chip bg={C.honeySoft} size={26} style={{ marginTop: 14 }}><CoinRupiahIcon size={30} /> +10 {tx("Poin (Rp 10)", "Points (Rp 10)")}</Chip>}
                    </Card>
                  </div>
                );
              })()}
            </At>

            <Toast at={152} x={1090} y={560} icon={<CoinRupiahIcon size={52} />}>{tx("+25 XP · +10 Poin — Tercatat!", "+25 XP · +10 Points — Logged!")}</Toast>
            <Burst at={152} x={1300} y={520} count={26} />
          </CameraRig>
        </Blur>

        <Cursor
          pts={[
            { f: 4, x: 1500, y: 160 }, { f: 30, x: 1200, y: 600 }, { f: 52, x: 610, y: 860 },
            { f: 70, x: 560, y: 700 }, { f: 94, x: 430, y: 604 }, { f: 112, x: 560, y: 760 }, { f: 148, x: 600, y: 880 }, { f: 190, x: 1100, y: 540 },
          ]}
          clicks={[52, 96, 150]}
        />
      </Stage>

      {/* L4 caption */}
      <Caption x={1090} y={150} w={720} vy={190}>
        <Kinetic words={tx(["Catat", "dalam", "hitungan", "detik."], ["Log", "it", "in", "seconds."])} size={96} start={18} highlight={{ 3: "rgba(88,204,2,0.45)" }} exitAt={190} />
        <div style={{ display: "flex", gap: 14, marginTop: 26, flexWrap: "wrap" }}>
          {tx(["Tanpa kaku", "Hangat & tactile", "Anti ribet"], ["Never stiff", "Warm & tactile", "Zero hassle"]).map((t, i) => {
            const e = useEnter(44 + i * 6, { y: 30, cfg: "bounce" });
            return <div key={t} style={e.style}><Chip bg={[C.honeySoft, C.matchaSoft, C.peachSoft][i]} size={26}>{t}</Chip></div>;
          })}
        </div>
      </Caption>

      {/* warm light-leak as we emerge from the vault */}
      <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 50%, #FFF7D6, #FFE27A 70%)", opacity: 1 - ease(frame, 0, 26) }} />
      <PostGrade />
    </AbsoluteFill>
  );
};

import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { AccessoryPreviewIcon, CustomizablePetAvatar } from "@/components/illustrations/PetAvatarSystem";
import { PersonaAvatar } from "@/components/illustrations/PersonaAvatars";
import { CoinRupiahIcon, RewardsTicketIcon, CheckBadgeIcon } from "@/components/illustrations/CozyIcons";
import { C, FONT } from "../lib/theme";
import { breathe, clampOpts, ease, rnd, useEnter } from "../lib/motion";
import { Blur, CameraRig, Caption, GradientMesh, PostGrade, Stage } from "../lib/Layers";
import { At, Burst, Card, Chip, Cursor, Kinetic, Toast } from "../lib/ui";
import { useMoney, useNum, useTx } from "../lib/lang";

export const POINTS_CLICKS = { approve: 120 } as const;
export const EQUIPS = [
  { at: 150, slot: "head", id: "head_straw_hat", price: 400 },
  { at: 164, slot: "outfit", id: "outfit_tee", price: 500 },
  { at: 178, slot: "head", id: "head_pastel_ribbon", price: 900 },
  { at: 192, slot: "outfit", id: "outfit_knit_sweater", price: 1100 },
  { at: 206, slot: "neck", id: "neck_knit_scarf", price: 800 },
  { at: 220, slot: "face", id: "face_round_glasses", price: 0 },
  { at: 230, slot: "aura", id: "aura_pink_hearts", price: 0 },
  { at: 240, slot: "background", id: "bg_picnic_park", price: 0 },
] as const;
const TILE = { x0: 1046, y0: 612, w: 190, h: 170, gx: 14, gy: 14 };
const tileCenter = (i: number) => ({ x: TILE.x0 + (i % 4) * (TILE.w + TILE.gx) + TILE.w / 2, y: TILE.y0 + Math.floor(i / 4) * (TILE.h + TILE.gy) + TILE.h / 2 });

export const Scene6Points: React.FC = () => {
  const frame = useCurrentFrame();
  const tx = useTx();
  const money = useMoney();
  const num = useNum();

  const balKeys: [number, number][] = [[0, 4500], [10, 4500], [18, 4535], [26, 4535], [34, 4595], [42, 4595], [50, 4645], [122, 4645], [134, 4145]];
  let running = 4145;
  EQUIPS.forEach((q) => { balKeys.push([q.at, running]); running -= q.price; balKeys.push([q.at + 8, running]); });
  const bal = interpolate(frame, balKeys.map((k) => k[0]), balKeys.map((k) => k[1]), { ...clampOpts, easing: Easing.bezier(0.2, 0.8, 0.2, 1) });
  const walletIn = useEnter(0, { y: 70, rotateY: 35, cfg: "heavy" });
  const A = ease(frame, 52, 64) * (1 - ease(frame, 146, 160) * 0.55);
  const B = ease(frame, 140, 156) * 0.55 + 0.45 * ease(frame, 150, 160);
  const aOp = 0.6 + 0.4 * (frame < 150 ? ease(frame, 52, 64) : 1 - ease(frame, 146, 160) * 0.58);
  const bOp = frame < 150 ? 0.6 * ease(frame, 40, 54) : 0.6 + 0.4 * ease(frame, 150, 162);

  const sources = [
    { t: tx("Catat kas rinci", "Detailed cashbook"), v: 35, at: 10, ic: "📒" },
    { t: tx("Main game Arcade", "Arcade game"), v: 60, at: 26, ic: "🎮" },
    { t: tx("Stiker semangat Ortu", "Parent cheer sticker"), v: 50, at: 42, ic: "💌" },
  ];

  const ticket = useEnter(64, { y: 40, rotateY: 40, cfg: "bounce" });
  const parent = useEnter(92, { y: 60, rotateY: -35, cfg: "heavy" });
  const saldo = useEnter(110, { y: 50, rotateY: -35, cfg: "heavy" });
  const approved = frame >= POINTS_CLICKS.approve + 2;
  const saldoVal = 2325000 + Math.round(500 * ease(frame, 126, 146));

  const equipped = (q: (typeof EQUIPS)[number]) => frame >= q.at && !EQUIPS.some((o) => o.slot === q.slot && o.at > q.at && frame >= o.at);
  const eq: Record<string, string> = {};
  EQUIPS.forEach((q) => { if (frame >= q.at) eq[q.slot] = q.id; });
  const lastEquip = EQUIPS.filter((q) => frame >= q.at).slice(-1)[0];
  const hop = lastEquip ? Math.max(0, 1 - (frame - lastEquip.at) / 14) * Math.abs(Math.sin((frame - lastEquip.at) / 2.2)) * 46 : 0;
  const spin = lastEquip ? Math.max(0, 1 - (frame - lastEquip.at) / 12) * 14 * Math.sin((frame - lastEquip.at) / 1.6) : 0;
  const names: Record<string, [string, string]> = {
    head_straw_hat: ["Topi Jerami", "Straw Hat"], outfit_tee: ["Kaos Polos", "Plain Tee"], head_pastel_ribbon: ["Pita Pastel", "Pastel Ribbon"],
    outfit_knit_sweater: ["Sweater Rajut", "Knit Sweater"], neck_knit_scarf: ["Syal Rajut", "Knit Scarf"], face_round_glasses: ["Kacamata", "Round Glasses"],
    aura_pink_hearts: ["Aura Hati", "Heart Aura"], bg_picnic_park: ["Taman Piknik", "Picnic Park"],
  };

  return (
    <AbsoluteFill style={{ background: C.honeySoft, overflow: "hidden" }}>
      <GradientMesh base={C.oat} blobs={[C.honeySoft, C.matchaSoft, C.peachSoft, C.taroSoft]} speed={1.1} />
      <AbsoluteFill>
        {Array.from({ length: 20 }).map((_, i) => (
          <div key={i} style={{ position: "absolute", left: rnd(i) * 1880, top: ((frame * (0.7 + rnd(i + 3)) + rnd(i + 8) * 1200) % 1200) - 60, opacity: 0.45 }}><CoinRupiahIcon size={30 + rnd(i + 6) * 30} /></div>
        ))}
      </AbsoluteFill>

      <Stage>
        <Blur on={false}>
          <CameraRig rx={3} ry={Math.sin(frame / 50) * 1.6} origin="50% 55%">
            {/* points wallet */}
            <At x={60} y={190} w={500}>
              <div style={walletIn.style}>
                <Card bg={C.white} lip={C.honeyLip} style={{ padding: "24px 26px", boxShadow: `0 10px 0 0 ${C.ink}` }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                    <div style={{ transform: `rotate(${breathe(frame, 6, 12)}deg)` }}><CoinRupiahIcon size={84} /></div>
                    <div>
                      <div style={{ fontFamily: FONT.body, fontWeight: 800, fontSize: 26, color: C.mocha }}>{tx("Dompet Poin", "Points Wallet")}</div>
                      <div style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 64, color: C.ink }}>{num(bal)}</div>
                    </div>
                  </div>
                  <Chip bg={C.matchaSoft} size={26} style={{ margin: "14px 0" }}>{tx("1 Poin = Rp 1", "1 Point = Rp 1")}</Chip>
                  <div style={{ fontFamily: FONT.display, fontWeight: 700, fontSize: 28, color: C.ink, margin: "6px 0 10px" }}>{tx("Cara dapat poin", "How to earn")}</div>
                  <div style={{ display: "grid", gap: 12 }}>
                    {sources.map((s, i) => {
                      const e = ease(frame, s.at, s.at + 10, Easing.bezier(0.2, 1.3, 0.3, 1));
                      return (
                        <div key={i} style={{ opacity: e, transform: `translateX(${(1 - e) * -60}px) scale(${1 + Math.max(0, 1 - (frame - s.at - 8) / 10) * 0.08})`, display: "flex", alignItems: "center", gap: 12, padding: "12px 16px", background: C.vanilla, border: `3px solid ${C.ink}`, borderRadius: 20 }}>
                          <span style={{ fontSize: 38 }}>{s.ic}</span>
                          <span style={{ flex: 1, fontFamily: FONT.body, fontWeight: 800, fontSize: 25, color: C.ink }}>{s.t}</span>
                          <span style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 28, color: C.matchaLip }}>+{s.v}</span>
                        </div>
                      );
                    })}
                  </div>
                </Card>
              </div>
            </At>
            <Burst at={26} x={300} y={420} count={14} life={36} spread={240} />
            <Burst at={42} x={300} y={420} count={14} life={36} spread={240} colors={[C.peach, C.honey, C.taro]} />

            {/* ROW A — points → cash via parent */}
            <At x={620} y={180} w={1240}>
              <div style={{ opacity: aOp, transform: `scale(${1 + A * 0.01})` }}>
                <Chip bg={C.matchaSoft} size={30} style={{ marginBottom: 12 }}>💵 {tx("Tukar jadi uang · lewat orang tua", "Cash in · with a parent's OK")}</Chip>
                <div style={{ display: "flex", gap: 26, alignItems: "stretch" }}>
                  <div style={{ ...ticket.style, flex: "0 0 380px" }}>
                    <Card bg={C.honeySoft} lip={C.honeyLip} style={{ padding: "22px 24px", height: 296, borderStyle: "dashed" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 12 }}><RewardsTicketIcon size={58} /><div style={{ fontFamily: FONT.display, fontWeight: 700, fontSize: 27, color: C.ink, whiteSpace: "nowrap" }}>{tx("Tiket Tukar Emas", "Golden Cashout Ticket")}</div></div>
                      <div style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 54, color: C.honeyLip, margin: "18px 0 6px" }}>500 {tx("Poin", "Pts")}</div>
                      <div style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 34, color: C.ink }}>= {money(500)}</div>
                      <div style={{ marginTop: 14, fontFamily: FONT.body, fontWeight: 800, fontSize: 24, color: approved ? C.matchaLip : C.mocha }}>{approved ? tx("✓ Disetujui!", "✓ Approved!") : tx("⏳ Menunggu persetujuan…", "⏳ Awaiting approval…")}</div>
                    </Card>
                  </div>
                  <div style={{ alignSelf: "center", fontSize: 54, opacity: ease(frame, 88, 98) }}>➜</div>
                  <div style={{ ...parent.style, flex: "0 0 400px" }}>
                    <Card bg={C.taroSoft} lip={C.taroLip} style={{ padding: "18px 22px", height: 296 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 12 }}><PersonaAvatar role="supervisor" size={66} /><div style={{ fontFamily: FONT.display, fontWeight: 700, fontSize: 30, color: C.ink }}>{tx("Orang Tua", "Parent")}</div></div>
                      <div style={{ fontFamily: FONT.body, fontWeight: 700, fontSize: 24, color: C.ink, margin: "10px 0 14px" }}>{tx("Dika ingin menukar 500 Poin jadi uang.", "Dika wants to cash in 500 points.")}</div>
                      <div style={{ textAlign: "center", padding: "14px 0", borderRadius: 22, border: `3px solid ${C.ink}`, borderBottomWidth: frame >= POINTS_CLICKS.approve && frame < POINTS_CLICKS.approve + 5 ? 3 : 8, background: approved ? C.matcha : C.white, color: approved ? C.white : C.ink, fontFamily: FONT.display, fontWeight: 700, fontSize: 36 }}>{approved ? "✓ " + tx("Disetujui", "Approved") : tx("Setujui", "Approve")}</div>
                    </Card>
                  </div>
                  <div style={{ ...saldo.style, flex: 1 }}>
                    <Card bg={C.matchaSoft} lip={C.matchaLip} style={{ padding: "18px 22px", height: 296 }}>
                      <div style={{ fontFamily: FONT.body, fontWeight: 800, fontSize: 24, color: C.mocha }}>{tx("Saldo Dompet", "Wallet Balance")}</div>
                      <div style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 38, color: C.ink, margin: "10px 0" }}>{money(saldoVal)}</div>
                      {frame >= 126 && <Chip bg={C.white} size={28} style={{ transform: `scale(${1 + Math.max(0, 1 - (frame - 130) / 10) * 0.2})` }}>+{money(500)}</Chip>}
                    </Card>
                  </div>
                </div>
              </div>
            </At>
            <Toast at={128} until={176} x={60} y={880} icon={<CoinRupiahIcon size={46} />}>{tx("+Rp 500 masuk dompet!", "+Rp 500 in your wallet!")}</Toast>
            <Burst at={126} x={1620} y={380} count={22} life={44} />

            {/* ROW B — dress up the pet */}
            <At x={620} y={560} w={1240}>
              <div style={{ opacity: bOp }}>
                <Chip bg={C.peachSoft} size={30} style={{ marginBottom: 12 }}>🎀 {tx("Dandani pet kesayangan", "Dress up your pet")}</Chip>
                <div style={{ display: "flex", gap: 26 }}>
                  <div style={{ flex: "0 0 400px" }}>
                    <Card bg={C.white} lip={C.peachLip} style={{ height: 380, padding: 10, position: "relative", overflow: "hidden" }}>
                      {eq.background && <div style={{ position: "absolute", inset: 0, background: "linear-gradient(#DFF3FF, #EFFBE6 60%, #B5E889 60%)", opacity: 0.9 }} />}
                      <div style={{ position: "relative", width: 400, margin: "-18px auto 0", transform: `translateY(${-hop}px) rotate(${spin}deg)`, transformOrigin: "50% 90%" }}>
                        <CustomizablePetAvatar species="red_panda" stage={3} mood="happy" equippedAccessories={eq} className="w-full" />
                      </div>
                      <div style={{ position: "absolute", left: 14, bottom: 12, opacity: lastEquip ? 1 : 0 }}>
                        <Chip bg={C.matcha} color={C.white} size={22}>✓ {lastEquip ? tx(names[lastEquip.id][0], names[lastEquip.id][1]) : ""}</Chip>
                      </div>
                    </Card>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: `repeat(4, ${TILE.w}px)`, gap: `${TILE.gy}px ${TILE.gx}px`, alignContent: "start" }}>
                    {EQUIPS.map((q, i) => {
                      const e = useEnter(148 + i * 3, { y: 36, rotateX: -35, cfg: "bounce" });
                      const on = equipped(q);
                      const press = frame >= q.at - 1 && frame < q.at + 6;
                      return (
                        <div key={q.id} style={e.style}>
                          <div style={{ height: TILE.h, textAlign: "center", padding: "8px 6px", borderRadius: 24, border: `3px solid ${on ? C.matchaLip : C.ink}`, borderBottomWidth: press ? 3 : 8, background: on ? C.matchaSoft : C.white, transform: `translateY(${press ? 5 : 0}px) scale(${press ? 0.97 : 1})` }}>
                            <div style={{ width: 84, height: 84, margin: "0 auto" }}><AccessoryPreviewIcon accessoryId={q.id} className="w-full h-full" /></div>
                            <div style={{ fontFamily: FONT.body, fontWeight: 800, fontSize: 19, color: C.ink, lineHeight: 1.1, margin: "4px 0 6px" }}>{tx(names[q.id][0], names[q.id][1])}</div>
                            {on ? <Chip bg={C.matcha} color={C.white} size={18} style={{ padding: "2px 12px" }}>✓ {tx("Terpakai", "Worn")}</Chip> : <Chip bg={q.price ? C.honeySoft : C.taroSoft} size={18} style={{ padding: "2px 12px" }}>{q.price ? q.price : tx("Hadiah", "Gift")}</Chip>}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </At>
            {EQUIPS.map((q, i) => <Burst key={q.id} at={q.at} x={820} y={780} count={16} life={34} spread={260} colors={[[C.peach, C.honey, C.white], [C.taro, C.sky, C.white], [C.matcha, C.honey, C.white]][i % 3]} />)}
          </CameraRig>
        </Blur>
        <Cursor
          pts={[
            { f: 70, x: 400, y: 700 },
            { f: 100, x: 1010, y: 520 },
            { f: POINTS_CLICKS.approve - 2, x: 1130, y: 480 },
            { f: 140, x: 1300, y: 640 },
            ...EQUIPS.map((q, i) => ({ f: q.at - 1, x: tileCenter(i).x + 20, y: tileCenter(i).y + 20 })),
            { f: 250, x: 1500, y: 900 },
          ]}
          clicks={[POINTS_CLICKS.approve, ...EQUIPS.map((q) => q.at)]}
        />
      </Stage>

      <Caption x={60} y={34} w={1800} vy={190}>
        <Kinetic words={tx(["Poinmu", "berharga:", "jadi", "uang", "atau", "gaya", "pet!"], ["Points", "pay", "off:", "real", "cash", "or", "pet", "style!"])} size={70} start={4} highlight={tx<Record<number, string>>({ 3: "rgba(88,204,2,0.45)", 5: "rgba(255,139,123,0.5)" }, { 4: "rgba(88,204,2,0.45)", 6: "rgba(255,139,123,0.5)" })} exitAt={226} />
      </Caption>
      <PostGrade vignette={0.2} />
    </AbsoluteFill>
  );
};

import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { CustomizablePetAvatar, type PetSpecies } from "@/components/illustrations/PetAvatarSystem";
import { FlameStreakIcon, CoinRupiahIcon, ParentHeartIcon } from "@/components/illustrations/CozyIcons";
import { C, FONT } from "../lib/theme";
import { breathe, clampOpts, ease, rnd, useEnter } from "../lib/motion";
import { Blur, CameraRig, Caption, GradientMesh, PostGrade, Stage } from "../lib/Layers";
import { At, Bar, Burst, Card, Chip, Cursor, Kinetic, Star, Toast } from "../lib/ui";
import { useNum, useTx } from "../lib/lang";

export const FAMILY_CLICKS = { cheer1: 66, cheer2: 92 } as const;

const Avatar: React.FC<{ e: string; bg: string; size?: number }> = ({ e, bg, size = 64 }) => (
  <div style={{ width: size, height: size, borderRadius: "50%", background: bg, border: `3px solid ${C.ink}`, display: "grid", placeItems: "center", fontSize: size * 0.55, flex: "0 0 auto" }}>{e}</div>
);

export const Scene7FamilyHome: React.FC = () => {
  const frame = useCurrentFrame();
  const tx = useTx();
  const num = useNum();

  const focus1 = 1 - ease(frame, 104, 116);
  const focus3 = ease(frame, 184, 196);
  const focus2 = Math.max(0, 1 - focus1 - focus3);
  const op = (v: number) => 0.6 + 0.4 * v;
  const p1 = useEnter(0, { y: 90, rotateY: 38, cfg: "heavy" });
  const p2 = useEnter(8, { y: 90, rotateX: -35, cfg: "heavy" });
  const p3 = useEnter(16, { y: 90, rotateY: -38, cfg: "heavy" });

  const members = [
    { n: "Dika", role: tx("Anak", "Kid"), e: "🦊", bg: C.skySoft, m: 4, streak: 14 },
    { n: "Adel", role: tx("Anak", "Kid"), e: "🐰", bg: C.peachSoft, m: 3, streak: 9 },
    { n: "Kak Rafi", role: tx("Kakak", "Sibling"), e: "🧢", bg: C.matchaSoft, m: 2, streak: 6 },
  ];
  const c1 = frame >= FAMILY_CLICKS.cheer1 + 2;
  const c2 = frame >= FAMILY_CLICKS.cheer2 + 2;

  const podium = [
    { n: "Adel", xp: 1105, h: 250, sp: "hamster_cheek" as PetSpecies, rank: 2, col: C.skySoft, x: 0 },
    { n: "Dika", xp: 1240, h: 340, sp: "red_panda" as PetSpecies, rank: 1, col: C.honey, x: 1 },
    { n: "Rafi", xp: 980, h: 190, sp: "lop_bunny" as PetSpecies, rank: 3, col: C.peachSoft, x: 2 },
  ];

  const chat = [
    { at: 202, me: false, e: "🐰", bg: C.peachSoft, t: tx("Aku selesai game Arcade! 🎮", "I finished an Arcade game! 🎮") },
    { at: 220, me: false, e: "🌷", bg: C.taroSoft, t: tx("Hebat, Adel! Mau tukar poin?", "Brilliant, Adel! Cash in your points?") },
    { at: 238, me: true, e: "🦊", bg: C.skySoft, t: tx("Aku mau beli topi buat pet 🎩", "I'll buy my pet a hat 🎩") },
    { at: 254, me: false, e: "🧢", bg: C.matchaSoft, t: tx("Yuk makan malam bareng! 🍲", "Dinner together tonight! 🍲") },
  ];
  const typing = frame >= 192 && frame < 202;

  return (
    <AbsoluteFill style={{ background: C.oat, overflow: "hidden" }}>
      <GradientMesh base={C.oat} blobs={[C.peachSoft, C.honeySoft, C.taroSoft, C.skySoft]} speed={1} />
      <AbsoluteFill>
        {Array.from({ length: 14 }).map((_, i) => (
          <div key={i} style={{ position: "absolute", left: rnd(i) * 1880, top: 40 + rnd(i + 4) * 1000 + breathe(frame, 18, 22, i * 10), opacity: 0.35, fontSize: 40 + rnd(i) * 30, transform: `rotate(${breathe(frame, 14, 20, i)}deg)` }}>{["💛", "✨", "💬", "⭐"][i % 4]}</div>
        ))}
      </AbsoluteFill>

      <Stage>
        <Blur on={false}>
          <CameraRig rx={3} ry={Math.sin(frame / 55) * 2} origin="50% 55%">
            {/* PANEL 1 — progress + cheer + comment */}
            <At x={50} y={170} w={580}>
              <div style={{ ...p1.style, opacity: (p1.style.opacity as number) * op(focus1) }}>
                <Card bg={C.white} lip={C.skyLip} style={{ padding: "20px 22px", height: 830, boxShadow: `0 10px 0 0 ${C.ink}` }}>
                  <div style={{ fontFamily: FONT.display, fontWeight: 700, fontSize: 38, color: C.ink }}>🏠 {tx("Beranda Keluarga", "Family Home")}</div>
                  <div style={{ fontFamily: FONT.body, fontWeight: 800, fontSize: 24, color: C.mocha, marginBottom: 12 }}>{tx("Kemajuan setiap anggota", "Everyone's progress")}</div>
                  <div style={{ display: "grid", gap: 14 }}>
                    {members.map((m, i) => {
                      const e = useEnter(10 + i * 7, { y: 40, rotateX: -30, cfg: "bounce" });
                      const val = interpolate(frame, [20 + i * 6, 60 + i * 6], [0, m.m / 5], { ...clampOpts, easing: Easing.bezier(0.2, 0.9, 0.3, 1) });
                      const cheered = (i === 0 && c1) || (i === 1 && c2);
                      return (
                        <div key={m.n} style={e.style}>
                          <div style={{ padding: "12px 16px", background: cheered ? C.honeySoft : C.vanilla, border: `3px solid ${cheered ? C.honeyLip : C.ink}`, borderRadius: 24 }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                              <Avatar e={m.e} bg={m.bg} size={58} />
                              <div style={{ flex: 1 }}>
                                <div style={{ fontFamily: FONT.display, fontWeight: 700, fontSize: 30, color: C.ink }}>{m.n} <span style={{ fontFamily: FONT.body, fontSize: 20, color: C.mocha }}>· {m.role}</span></div>
                                <div style={{ fontFamily: FONT.body, fontWeight: 800, fontSize: 21, color: C.mocha }}>{tx("Misi hari ini", "Today's missions")} {m.m}/5</div>
                              </div>
                              <Chip bg={C.peachSoft} size={22} style={{ padding: "4px 12px" }}><FlameStreakIcon size={26} /> {m.streak}</Chip>
                            </div>
                            <div style={{ margin: "10px 0 8px" }}><Bar value={val} color={C.matcha} h={20} /></div>
                            <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                              {["❤️", "👏", "🔥"].map((r, k) => {
                                const hit = cheered && k === 0;
                                const press = i === 0 && k === 0 && frame >= FAMILY_CLICKS.cheer1 && frame < FAMILY_CLICKS.cheer1 + 6 || i === 1 && k === 0 && frame >= FAMILY_CLICKS.cheer2 && frame < FAMILY_CLICKS.cheer2 + 6;
                                return <div key={k} style={{ fontSize: 28, padding: "2px 12px", borderRadius: 999, border: `3px solid ${C.ink}`, background: hit ? C.berrySoft : C.white, transform: `scale(${press ? 0.85 : hit ? 1.12 : 1})` }}>{r}</div>;
                              })}
                              <div style={{ marginLeft: "auto", fontFamily: FONT.body, fontWeight: 800, fontSize: 20, color: C.mocha }}>💬 {tx("Beri semangat", "Cheer on")}</div>
                            </div>
                            {i === 0 && c1 && (
                              <div style={{ marginTop: 10, background: C.white, border: `3px solid ${C.ink}`, borderRadius: "18px 18px 18px 4px", padding: "8px 14px", fontFamily: FONT.body, fontWeight: 700, fontSize: 22, color: C.ink, opacity: ease(frame, FAMILY_CLICKS.cheer1 + 4, FAMILY_CLICKS.cheer1 + 14), transform: `translateY(${(1 - ease(frame, FAMILY_CLICKS.cheer1 + 4, FAMILY_CLICKS.cheer1 + 14)) * 14}px)` }}>
                                {tx("Ibu: Hebat, Dika! Streak 14 hari 🔥", "Mum: Brilliant, Dika! 14-day streak 🔥")} <b style={{ color: C.honeyLip }}>+5</b>
                              </div>
                            )}
                            {i === 1 && c2 && (
                              <div style={{ marginTop: 10, background: C.white, border: `3px solid ${C.ink}`, borderRadius: "18px 18px 18px 4px", padding: "8px 14px", fontFamily: FONT.body, fontWeight: 700, fontSize: 22, color: C.ink, opacity: ease(frame, FAMILY_CLICKS.cheer2 + 4, FAMILY_CLICKS.cheer2 + 14) }}>
                                {tx("Ayah: Semangat, Adel! 💪", "Dad: Keep going, Adel! 💪")} <b style={{ color: C.honeyLip }}>+5</b>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </Card>
              </div>
            </At>
            <Burst at={FAMILY_CLICKS.cheer1 + 2} x={330} y={440} count={16} life={38} colors={[C.berry, C.peach, C.honey, C.white]} spread={260} />
            <Burst at={FAMILY_CLICKS.cheer2 + 2} x={330} y={670} count={16} life={38} colors={[C.berry, C.peach, C.honey, C.white]} spread={260} />
            <Toast at={FAMILY_CLICKS.cheer1 + 6} until={140} x={1400} y={44} icon={<ParentHeartIcon size={44} />}>{tx("+5 Poin terkirim!", "+5 Points sent!")}</Toast>

            {/* PANEL 2 — activity ranking podium */}
            <At x={670} y={170} w={580}>
              <div style={{ ...p2.style, opacity: (p2.style.opacity as number) * op(focus2) }}>
                <Card bg={C.white} lip={C.honeyLip} style={{ padding: "20px 22px", height: 830, position: "relative", overflow: "hidden", boxShadow: `0 10px 0 0 ${C.ink}` }}>
                  <div style={{ fontFamily: FONT.display, fontWeight: 700, fontSize: 38, color: C.ink }}>🏆 {tx("Peringkat Keaktifan", "Activity Ranking")}</div>
                  <div style={{ display: "flex", gap: 8, margin: "10px 0 6px" }}>
                    <Chip bg={C.honey} size={22}>{tx("Mingguan", "Weekly")}</Chip><Chip bg={C.white} size={22}>{tx("Bulanan", "Monthly")}</Chip>
                  </div>
                  <div style={{ position: "absolute", left: 20, right: 20, bottom: 24, display: "flex", alignItems: "flex-end", gap: 14 }}>
                    {podium.map((p) => {
                      const rise = ease(frame, 120 + p.x * 8, 150 + p.x * 8, Easing.bezier(0.2, 1.25, 0.3, 1));
                      return (
                        <div key={p.n} style={{ flex: "1 1 0", minWidth: 0, textAlign: "center" }}>
                          <div style={{ width: "100%", marginBottom: 6, transform: `translateY(${(1 - rise) * 160 - (p.rank === 1 ? Math.abs(Math.sin(frame / 7)) * 14 : 0)}px) scale(${p.rank === 1 ? 1.5 : 1.25})`, transformOrigin: "50% 100%", opacity: rise }}>
                            {p.rank === 1 && <div style={{ position: "absolute", left: "50%", top: "21%", zIndex: 5, fontSize: 38, lineHeight: 1, transform: `translateX(-50%) rotate(${breathe(frame, 8, 10)}deg)` }}>👑</div>}
                            <CustomizablePetAvatar species={p.sp} stage={3} mood="happy" className="w-full" />
                          </div>
                          <div style={{ height: p.h * rise, background: p.col, border: `3px solid ${C.ink}`, borderBottom: "none", borderRadius: "18px 18px 0 0", display: "grid", alignContent: "start", paddingTop: 12 }}>
                            <div style={{ fontFamily: FONT.display, fontWeight: 700, fontSize: 52, color: C.ink }}>{p.rank}</div>
                            <div style={{ fontFamily: FONT.body, fontWeight: 800, fontSize: 24, color: C.ink }}>{p.n}</div>
                            <div style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 21, color: C.mocha }}>{num(p.xp * rise)} XP</div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </Card>
              </div>
            </At>
            <Burst at={150} x={960} y={470} count={26} life={50} spread={340} />

            {/* PANEL 3 — family chat */}
            <At x={1290} y={170} w={580}>
              <div style={{ ...p3.style, opacity: (p3.style.opacity as number) * op(focus3) }}>
                <Card bg={C.white} lip={C.taroLip} style={{ padding: "20px 22px", height: 830, display: "flex", flexDirection: "column", boxShadow: `0 10px 0 0 ${C.ink}` }}>
                  <div style={{ fontFamily: FONT.display, fontWeight: 700, fontSize: 38, color: C.ink }}>💬 {tx("Chat Keluarga", "Family Chat")}</div>
                  <div style={{ fontFamily: FONT.body, fontWeight: 800, fontSize: 24, color: C.mocha, marginBottom: 12 }}>{tx("Ngobrol bareng, kapan saja", "Chat together, anytime")}</div>
                  <div style={{ display: "grid", gap: 14, alignContent: "start", flex: 1 }}>
                    {chat.map((m, i) => {
                      const e = ease(frame, m.at, m.at + 10, Easing.bezier(0.2, 1.3, 0.3, 1));
                      return (
                        <div key={i} style={{ display: "flex", gap: 10, alignItems: "flex-end", flexDirection: m.me ? "row-reverse" : "row", opacity: e, transform: `translateY(${(1 - e) * 30}px) scale(${0.85 + e * 0.15})` }}>
                          <Avatar e={m.e} bg={m.bg} size={52} />
                          <div style={{ maxWidth: 400, padding: "12px 18px", background: m.me ? C.skySoft : C.vanilla, border: `3px solid ${C.ink}`, borderRadius: m.me ? "22px 22px 4px 22px" : "22px 22px 22px 4px", fontFamily: FONT.body, fontWeight: 700, fontSize: 25, color: C.ink }}>{m.t}</div>
                        </div>
                      );
                    })}
                    {typing && (
                      <div style={{ display: "flex", gap: 8, padding: "12px 20px", background: C.vanilla, border: `3px solid ${C.ink}`, borderRadius: 999, width: 110 }}>
                        {[0, 1, 2].map((d) => <div key={d} style={{ width: 14, height: 14, borderRadius: "50%", background: C.mocha, transform: `translateY(${Math.sin(frame / 3 + d) * 5}px)` }} />)}
                      </div>
                    )}
                  </div>
                  <div style={{ display: "flex", gap: 12, alignItems: "center", marginTop: 12 }}>
                    <div style={{ flex: 1, padding: "14px 20px", borderRadius: 999, border: `3px solid ${C.ink}`, background: C.vanilla, fontFamily: FONT.body, fontWeight: 700, fontSize: 24, color: C.mocha }}>{tx("Tulis pesan…", "Write a message…")}</div>
                    <div style={{ width: 62, height: 62, borderRadius: "50%", background: C.matcha, border: `3px solid ${C.ink}`, borderBottomWidth: 7, display: "grid", placeItems: "center", fontSize: 28, color: C.white }}>➤</div>
                  </div>
                </Card>
              </div>
            </At>
          </CameraRig>
        </Blur>
        <Cursor
          pts={[
            { f: 20, x: 900, y: 120 },
            { f: FAMILY_CLICKS.cheer1 - 2, x: 108, y: 436 },
            { f: FAMILY_CLICKS.cheer2 - 2, x: 108, y: 672 },
            { f: 120, x: 960, y: 700 },
            { f: 250, x: 1560, y: 900 },
          ]}
          clicks={[FAMILY_CLICKS.cheer1, FAMILY_CLICKS.cheer2]}
        />
      </Stage>

      <Caption x={50} y={34} w={1820} vy={190}>
        <Kinetic words={tx(["Satu", "keluarga,", "saling", "menyemangati!"], ["One", "family,", "cheering", "each", "other", "on!"])} size={80} start={4} highlight={tx<Record<number, string>>({ 3: "rgba(255,139,123,0.5)" }, { 4: "rgba(255,139,123,0.5)" })} exitAt={252} />
      </Caption>
      <PostGrade vignette={0.2} />
    </AbsoluteFill>
  );
};

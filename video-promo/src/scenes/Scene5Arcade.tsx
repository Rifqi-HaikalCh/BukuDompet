import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { MochiCompanion } from "@/components/illustrations/MochiCompanion";
import { FlameStreakIcon, XpStarIcon } from "@/components/illustrations/CozyIcons";
import { C, FONT } from "../lib/theme";
import { breathe, clampOpts, ease, easeIO, rnd, useEnter } from "../lib/motion";
import { Blur, CameraRig, Caption, GradientMesh, PostGrade, Stage } from "../lib/Layers";
import { At, Bar, Burst, Card, Chip, Cursor, Kinetic, Star } from "../lib/ui";
import { MedalCelebration } from "../lib/Celebrate";
import { useTx } from "../lib/lang";

export const ROUND_START = [62, 98, 134] as const;
export const CELEBRATE_AT = 182;

export const Scene5Arcade: React.FC = () => {
  const frame = useCurrentFrame();
  const tx = useTx();

  const cats = [
    { e: "📚", n: tx("Bahasa", "Language"), bg: C.taroSoft },
    { e: "💰", n: tx("Uang & Logika", "Money & Logic"), bg: C.honeySoft },
    { e: "💗", n: tx("Empati & Emosi", "Empathy & Emotion"), bg: C.peachSoft },
    { e: "🔬", n: tx("Memori & Sains", "Memory & Science"), bg: C.matchaSoft },
  ];
  const rounds = [
    { item: tx("Nasi & lauk 🍚", "Rice & dishes 🍚"), need: true },
    { item: tx("Boba gula aren 🧋", "Brown-sugar boba 🧋"), need: false },
    { item: tx("Buku tulis 📒", "Notebook 📒"), need: true },
  ];

  const push = easeIO(frame, 40, 62);
  const sway = Math.sin(frame / 45) * 1.5;
  const hub = useEnter(0, { y: 70, rotateY: 35, cfg: "heavy" });
  const game = useEnter(30, { y: 90, scale: 0.7, rotateX: -30, cfg: "bounce" });
  const mochi = useEnter(40, { y: 100, rotateY: -35, cfg: "bounce" });

  // which round + local progress
  const ri = frame >= ROUND_START[2] ? 2 : frame >= ROUND_START[1] ? 1 : 0;
  const rs = ROUND_START[ri];
  const rf = frame - rs;
  const correctAt = rs + 18;
  const answered = frame >= correctAt;
  const doneCount = ROUND_START.filter((s) => frame >= s + 18).length;
  const score = doneCount * 10;
  const combo = doneCount;
  const timer = interpolate(frame, [62, 175], [1, 0.38], clampOpts);
  const itemIn = ease(frame, rs, rs + 12, Easing.bezier(0.2, 1.3, 0.3, 1));
  const itemOut = answered ? ease(frame, correctAt + 8, correctAt + 16) : 0;
  const result = frame >= 156 && frame < CELEBRATE_AT + 4 ? ease(frame, 156, 168, Easing.bezier(0.2, 1.4, 0.3, 1)) : 0;
  const hop = Math.abs(Math.sin(Math.max(0, frame - 70) / 6)) * 50 * ease(frame, 62, 70) * (1 - ease(frame, 176, 184));

  const btnPos = { need: { x: 830, y: 870 }, want: { x: 1110, y: 870 } };
  const pts: { f: number; x: number; y: number }[] = [{ f: 22, x: 700, y: 360 }, { f: 40, x: 300, y: 620 }];
  ROUND_START.forEach((s, i) => {
    const p = rounds[i].need ? btnPos.need : btnPos.want;
    pts.push({ f: s + 12, x: p.x + 10, y: p.y + 10 });
  });
  pts.push({ f: 170, x: 1000, y: 700 });

  return (
    <AbsoluteFill style={{ background: C.skySoft, overflow: "hidden" }}>
      <GradientMesh base="#EEF8FF" blobs={[C.taroSoft, C.honeySoft, C.skySoft, C.matchaSoft]} speed={1.4} />
      {/* L2 arcade environment: perspective grid floor + floating shapes */}
      <AbsoluteFill>
        <div style={{ position: "absolute", left: -300, right: -300, bottom: -80, height: 520, perspective: 500 }}>
          <div style={{ position: "absolute", inset: 0, transform: "rotateX(62deg)", transformOrigin: "50% 100%", backgroundImage: `linear-gradient(${C.taro}55 3px, transparent 3px), linear-gradient(90deg, ${C.taro}55 3px, transparent 3px)`, backgroundSize: "90px 90px", backgroundPosition: `0 ${(frame * 3) % 90}px`, opacity: 0.8 }} />
        </div>
        {Array.from({ length: 14 }).map((_, i) => (
          <div key={i} style={{ position: "absolute", left: rnd(i) * 1850, top: 60 + rnd(i + 4) * 800 + breathe(frame, 20, 20, i * 8), opacity: 0.5, transform: `rotate(${frame * 1.4 + i * 40}deg)` }}>
            <Star size={26 + rnd(i + 2) * 30} color={[C.honey, C.sky, C.peach, C.taro][i % 4]} />
          </div>
        ))}
      </AbsoluteFill>

      <Stage>
        <Blur on={false}>
          <CameraRig rx={3} ry={sway - push * 2} scale={1 + push * 0.06} origin="50% 55%">
            {/* arcade hub */}
            <At x={80} y={210} w={470}>
              <div style={hub.style}>
                <Card bg={C.white} lip={C.skyLip} style={{ padding: "22px 24px" }}>
                  <div style={{ fontFamily: FONT.display, fontWeight: 700, fontSize: 38, color: C.ink, marginBottom: 10 }}>🎮 {tx("Arcade Sekolah", "School Arcade")}</div>
                  <Chip bg={C.honeySoft} size={24} style={{ marginBottom: 16 }}>⏱ {tx("Jatah main hari ini", "Today's play time")} · 3/5</Chip>
                  <div style={{ display: "grid", gap: 14 }}>
                    {cats.map((c, i) => {
                      const sel = i === 1 && frame >= 44;
                      const e = useEnter(8 + i * 5, { y: 40, rotateX: -35, cfg: "bounce" });
                      const click = i === 1 && frame >= 44 && frame < 52 ? 0.94 : 1;
                      return (
                        <div key={i} style={{ ...e.style, transform: `${e.style.transform} scale(${(sel ? 1.05 : 1) * click})` }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 14, padding: "14px 18px", background: sel ? C.honey : c.bg, border: `3px solid ${C.ink}`, borderBottomWidth: sel ? 7 : 6, borderRadius: 22, fontFamily: FONT.display, fontWeight: 700, fontSize: 30, color: C.ink }}>
                            <span style={{ fontSize: 44 }}>{c.e}</span>{c.n}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </Card>
              </div>
            </At>

            {/* gameplay: Kebutuhan vs Keinginan */}
            <At x={610} y={150} w={700}>
              <div style={game.style}>
                <Card bg={C.white} lip={C.honeyLip} style={{ padding: "22px 30px", height: 840, position: "relative", overflow: "hidden", boxShadow: `0 10px 0 0 ${C.ink}` }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div style={{ fontFamily: FONT.display, fontWeight: 700, fontSize: 36, color: C.ink }}>{tx("Kebutuhan vs Keinginan", "Need vs Want")}</div>
                    <Chip bg={C.honeySoft} size={26}>{tx("Skor", "Score")} {score}</Chip>
                  </div>
                  <div style={{ margin: "16px 0 8px" }}><Bar value={timer} color={timer < 0.5 ? C.peach : C.matcha} h={26} /></div>
                  <div style={{ display: "flex", gap: 12, alignItems: "center", minHeight: 62 }}>
                    {combo >= 1 && (
                      <Chip bg={C.peachSoft} size={28} style={{ transform: `scale(${1 + Math.max(0, 1 - (frame - correctAt) / 8) * 0.25})` }}>
                        <FlameStreakIcon size={32} /> Combo x{combo}
                      </Chip>
                    )}
                    {doneCount >= 1 && <Chip bg={C.matchaSoft} size={26}>+{doneCount * 10} {tx("Poin", "Pts")}</Chip>}
                  </div>
                  {/* item card */}
                  <div style={{ marginTop: 20, display: "grid", placeItems: "center", height: 330, position: "relative" }}>
                    {ROUND_START.map((s, i) => {
                      if (i !== ri) return null;
                      const flash = answered ? Math.max(0, 1 - (frame - correctAt) / 16) : 0;
                      return (
                        <div key={i} style={{ transform: `translateX(${(1 - itemIn) * -480 + itemOut * 560}px) rotate(${(1 - itemIn) * -14 + itemOut * 12}deg) scale(${0.8 + itemIn * 0.2})`, opacity: 1 - itemOut }}>
                          <div style={{ width: 520, padding: "46px 20px", textAlign: "center", background: answered ? C.matchaSoft : C.vanilla, border: `4px solid ${answered ? C.matchaLip : C.ink}`, borderRadius: 36, boxShadow: `0 10px 0 0 ${answered ? C.matchaLip : C.ink}`, fontFamily: FONT.display, fontWeight: 700, fontSize: 52, color: C.ink }}>
                            {rounds[i].item}
                            {answered && <div style={{ marginTop: 12, fontSize: 40, color: C.matchaLip, transform: `scale(${1 + flash * 0.3})` }}>✓ {tx("Benar!", "Correct!")}</div>}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div style={{ textAlign: "center", fontFamily: FONT.body, fontWeight: 800, fontSize: 30, color: C.mocha, margin: "6px 0 16px" }}>{tx("Termasuk yang mana?", "Which one is it?")}</div>
                  <div style={{ display: "flex", gap: 22 }}>
                    {[
                      { k: "need", t: tx("Kebutuhan", "Need"), col: C.sky, lip: C.skyLip },
                      { k: "want", t: tx("Keinginan", "Want"), col: C.peach, lip: C.peachLip },
                    ].map((b) => {
                      const right = rounds[ri].need === (b.k === "need");
                      const hit = answered && right;
                      const pressed = frame >= correctAt - 4 && frame < correctAt + 2 && right;
                      return (
                        <div key={b.k} style={{ flex: 1, textAlign: "center", padding: "22px 0", borderRadius: 28, border: `4px solid ${C.ink}`, borderBottomWidth: pressed ? 4 : 11, transform: `translateY(${pressed ? 7 : 0}px)`, background: hit ? C.matcha : b.col, fontFamily: FONT.display, fontWeight: 700, fontSize: 44, color: C.white }}>{b.t}</div>
                      );
                    })}
                  </div>
                  {/* result stamp */}
                  <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", background: `rgba(255,253,249,${result * 0.88})`, opacity: result }}>
                    <div style={{ transform: `scale(${0.6 + result * 0.4}) rotate(${-6 + result * 6}deg)`, textAlign: "center" }}>
                      <div style={{ fontSize: 120 }}>🏆</div>
                      <div style={{ fontFamily: FONT.display, fontWeight: 700, fontSize: 80, color: C.honeyLip, textShadow: `0 4px 0 ${C.ink}` }}>{tx("Sempurna!", "Perfect!")}</div>
                      <div style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: 56, color: C.ink }}>3/3</div>
                    </div>
                  </div>
                </Card>
              </div>
            </At>

            {/* cheering Mochi + XP */}
            <At x={1360} y={330 - hop} w={450}>
              <div style={mochi.style}>
                <div style={{ transform: `rotate(${Math.sin(frame / 6) * 4}deg)`, transformOrigin: "50% 100%" }}>
                  <MochiCompanion stage={3} mood={doneCount >= 2 ? "proud_combo" : "happy"} className="w-full" />
                </div>
              </div>
            </At>
            <At x={1360} y={190} w={450}>
              <div style={{ opacity: ease(frame, 66, 78) }}>
                <Card bg={C.white} lip={C.ink} style={{ padding: "14px 20px", display: "flex", alignItems: "center", gap: 14 }}>
                  <XpStarIcon size={48} />
                  <div style={{ fontFamily: FONT.display, fontWeight: 700, fontSize: 32, color: C.ink }}>+{score} XP</div>
                  <div style={{ marginLeft: "auto", fontFamily: FONT.body, fontWeight: 800, fontSize: 24, color: C.mocha }}>{doneCount}/3</div>
                </Card>
              </div>
            </At>

            {ROUND_START.map((s) => <Burst key={s} at={s + 18} x={960} y={520} count={16} life={34} spread={300} />)}
          </CameraRig>
        </Blur>
        <Cursor pts={pts} clicks={[44, ...ROUND_START.map((s) => s + 16)]} />
      </Stage>

      <Caption x={80} y={34} w={1760} vy={190}>
        <Kinetic words={tx(["Main", "game", "seru,", "dapat", "poin!"], ["Play", "fun", "games,", "earn", "points!"])} size={84} start={6} highlight={{ 4: "rgba(255,200,0,0.6)" }} exitAt={170} />
      </Caption>

      {/* big medal explosion */}
      <Stage>
        <MedalCelebration
          at={CELEBRATE_AT}
          medals={[
            { tier: "silver", glyph: "gamepad", title: tx("Bintang Arcade", "Arcade Star"), size: 260, dx: -330, dy: 30, delay: 6 },
            { tier: "gold", glyph: "piggy", title: tx("Jago Uang", "Money Whiz"), size: 360, dx: 0, dy: -30, delay: 0 },
            { tier: "bronze", glyph: "book", title: tx("Rajin Belajar", "Keen Learner"), size: 260, dx: 330, dy: 30, delay: 12 },
          ]}
          banner={tx("MEDALI BARU!", "NEW MEDALS!")}
          points={60}
          pointsLabel={tx("Poin", "Points")}
        />
      </Stage>
      <PostGrade vignette={0.2} />
    </AbsoluteFill>
  );
};

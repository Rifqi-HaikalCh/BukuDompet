import React from "react";
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile } from "remotion";
import { TransitionSeries, springTiming } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { slide } from "@remotion/transitions/slide";
import { wipe } from "@remotion/transitions/wipe";
import { flip } from "@remotion/transitions/flip";
import { ding, mouseClick, uiSwitch, whoosh } from "@remotion/sfx";
import { C, SCENES } from "./lib/theme";
import { LangProvider, type Lang } from "./lib/lang";
import durations from "./lib/vo-durations.json";
import { Scene1Mystery } from "./scenes/Scene1Mystery";
import { Scene2Ledger } from "./scenes/Scene2Ledger";
import { Scene3Biome } from "./scenes/Scene3Biome";
import { Scene4Detective } from "./scenes/Scene4Detective";
import { Scene5Arcade, CELEBRATE_AT, ROUND_START } from "./scenes/Scene5Arcade";
import { Scene6Points, POINTS_CLICKS, EQUIPS } from "./scenes/Scene6Points";
import { Scene7FamilyHome, FAMILY_CLICKS } from "./scenes/Scene7FamilyHome";
import { Scene8Finale } from "./scenes/Scene8Finale";

const T = [15, 18, 18, 20, 16, 18, 14] as const; // transition lengths between scenes
const timing = (n: number) => springTiming({ config: { damping: 200 }, durationInFrames: n, durationRestThreshold: 0.001 });
const D = SCENES.map((s, i) => s.len + (T[i] ?? 0));
const S = SCENES.map((s) => s.from);
const FPS = 30;

/** VO windows (global frames). Each clip starts 10f into its scene; if the take is longer than the scene allows it is sped up (max 1.3x). */
const voWindows = (lang: Lang) =>
  S.map((from, i) => {
    const dur = (durations as Record<Lang, number[]>)[lang][i] * FPS;
    const room = SCENES[i].len - 14;
    const rate = dur > room ? Math.min(1.3, dur / room) : 1;
    return { f: from + 10, len: Math.ceil(dur / rate), rate, file: `audio/${lang}/vo-scene${i + 1}.mp3` };
  });

const SFX_GAIN = 0.5; // sound effects sit well under the voiceover
const duck = (frame: number, wins: { f: number; len: number }[]) => {
  let v = 0.3;
  for (const w of wins) {
    const dip = interpolate(frame, [w.f - 8, w.f + 4, w.f + w.len - 4, w.f + w.len + 12], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    v = Math.min(v, 0.3 - 0.22 * dip);
  }
  return v;
};

const a = (f: string) => staticFile(`audio/${f}`);
const SFX: { f: number; src: string; vol: number }[] = [
  // S1 — mystery
  { f: 2, src: a("sfx-mystery-whoosh.mp3"), vol: 0.75 },
  { f: 22, src: whoosh, vol: 0.35 },
  { f: 140, src: a("sfx-vault-unlock.mp3"), vol: 0.85 },
  // S2 — instant ledger
  { f: S[1] + 52, src: mouseClick, vol: 0.55 },
  { f: S[1] + 96, src: mouseClick, vol: 0.45 },
  { f: S[1] + 150, src: mouseClick, vol: 0.55 },
  { f: S[1] + 152, src: a("sfx-ui-pop-streak.mp3"), vol: 0.8 },
  // S3 — biome + streak
  { f: S[2] - 4, src: whoosh, vol: 0.4 },
  { f: S[2] + 16, src: a("sfx-biome-bloom.mp3"), vol: 0.85 },
  { f: S[2] + 86, src: a("sfx-ui-pop-streak.mp3"), vol: 0.6 },
  // S4 — detective
  { f: S[3] - 2, src: whoosh, vol: 0.5 },
  { f: S[3] + 138, src: uiSwitch, vol: 0.55 },
  // S5 — arcade + medal explosion
  { f: S[4] - 2, src: whoosh, vol: 0.4 },
  { f: S[4] + 44, src: mouseClick, vol: 0.5 },
  ...ROUND_START.flatMap((r) => [
    { f: S[4] + r + 16, src: mouseClick, vol: 0.4 },
    { f: S[4] + r + 18, src: a("sfx-game-correct.mp3"), vol: 0.7 },
  ]),
  { f: S[4] + CELEBRATE_AT, src: a("sfx-medal-fanfare.mp3"), vol: 0.95 },
  { f: S[4] + CELEBRATE_AT + 8, src: a("sfx-arcade-win.mp3"), vol: 0.55 },
  { f: S[4] + CELEBRATE_AT + 36, src: a("sfx-coin-cascade.mp3"), vol: 0.7 },
  // S6 — points economy
  { f: S[5] - 2, src: whoosh, vol: 0.4 },
  { f: S[5] + 26, src: a("sfx-ui-pop-streak.mp3"), vol: 0.45 },
  { f: S[5] + 42, src: a("sfx-ui-pop-streak.mp3"), vol: 0.45 },
  { f: S[5] + POINTS_CLICKS.approve, src: mouseClick, vol: 0.55 },
  { f: S[5] + POINTS_CLICKS.approve + 6, src: a("sfx-cash-register.mp3"), vol: 0.75 },
  ...EQUIPS.flatMap((q) => [
    { f: S[5] + q.at, src: mouseClick, vol: 0.45 },
    { f: S[5] + q.at + 2, src: a("sfx-sparkle-equip.mp3"), vol: 0.55 },
  ]),
  // S7 — family home
  { f: S[6] - 2, src: whoosh, vol: 0.4 },
  { f: S[6] + FAMILY_CLICKS.cheer1, src: mouseClick, vol: 0.5 },
  { f: S[6] + FAMILY_CLICKS.cheer1 + 2, src: a("sfx-cheer-heart.mp3"), vol: 0.8 },
  { f: S[6] + FAMILY_CLICKS.cheer2, src: mouseClick, vol: 0.5 },
  { f: S[6] + FAMILY_CLICKS.cheer2 + 2, src: a("sfx-cheer-heart.mp3"), vol: 0.8 },
  { f: S[6] + 150, src: ding, vol: 0.5 },
  ...[202, 220, 238, 254].map((c) => ({ f: S[6] + c, src: a("sfx-chat-pop.mp3"), vol: 0.55 })),
  // S8 — finale
  { f: S[7] - 2, src: whoosh, vol: 0.35 },
  { f: S[7] + 34, src: ding, vol: 0.5 },
];

export const BukuDompetPromo: React.FC<{ lang: Lang }> = ({ lang }) => {
  const wins = voWindows(lang);
  return (
    <LangProvider lang={lang}>
      <AbsoluteFill style={{ background: C.oat }}>
        <TransitionSeries>
          <TransitionSeries.Sequence durationInFrames={D[0]}><Scene1Mystery /></TransitionSeries.Sequence>
          <TransitionSeries.Transition presentation={fade()} timing={timing(T[0])} />
          <TransitionSeries.Sequence durationInFrames={D[1]}><Scene2Ledger /></TransitionSeries.Sequence>
          <TransitionSeries.Transition presentation={slide({ direction: "from-bottom" })} timing={timing(T[1])} />
          <TransitionSeries.Sequence durationInFrames={D[2]}><Scene3Biome /></TransitionSeries.Sequence>
          <TransitionSeries.Transition presentation={wipe({ direction: "from-top-left" })} timing={timing(T[2])} />
          <TransitionSeries.Sequence durationInFrames={D[3]}><Scene4Detective /></TransitionSeries.Sequence>
          <TransitionSeries.Transition presentation={flip({ direction: "from-right" })} timing={timing(T[3])} />
          <TransitionSeries.Sequence durationInFrames={D[4]}><Scene5Arcade /></TransitionSeries.Sequence>
          <TransitionSeries.Transition presentation={wipe({ direction: "from-bottom-right" })} timing={timing(T[4])} />
          <TransitionSeries.Sequence durationInFrames={D[5]}><Scene6Points /></TransitionSeries.Sequence>
          <TransitionSeries.Transition presentation={slide({ direction: "from-right" })} timing={timing(T[5])} />
          <TransitionSeries.Sequence durationInFrames={D[6]}><Scene7FamilyHome /></TransitionSeries.Sequence>
          <TransitionSeries.Transition presentation={fade()} timing={timing(T[6])} />
          <TransitionSeries.Sequence durationInFrames={D[7]}><Scene8Finale /></TransitionSeries.Sequence>
        </TransitionSeries>

        {/* Audio — BGM (ducked under voiceover), VO per scene (per language), SFX synced to cuts / UI beats */}
        <Audio src={a("cozy-bgm.wav")} volume={(f) => duck(f, wins)} />
        {wins.map((w) => (
          <Sequence key={w.file} from={w.f} durationInFrames={w.len + 6} layout="none">
            <Audio src={staticFile(w.file)} volume={1} playbackRate={w.rate} />
          </Sequence>
        ))}
        {SFX.map((s, i) => (
          <Sequence key={i} from={s.f} durationInFrames={150} layout="none">
            <Audio src={s.src} volume={s.vol * SFX_GAIN} />
          </Sequence>
        ))}
      </AbsoluteFill>
    </LangProvider>
  );
};

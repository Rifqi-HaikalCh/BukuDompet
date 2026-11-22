// Uji V6.1: ringkasan cerita & games Anak SD untuk orang tua.
// Jalankan: npx tsx --tsconfig tsconfig.test.json tests/finance/v61-kid-insights.test.mts
import assert from "node:assert/strict";
import { arcadeInsights, storyInsights } from "../../src/lib/kid-insights.ts";
import type { ArcadePlay, StoryEntry } from "../../src/lib/family-types.ts";

let pass = 0, fail = 0;
const t = (name: string, f: () => void) => {
  try { f(); pass++; console.log("  ok  ", name); } catch (e) { fail++; console.log("  GAGAL", name, "\n   ", (e as Error).message.split("\n").slice(0, 6).join("\n    ")); }
};

const U = "k1";
const TODAY = "2026-11-22";
let n = 0;
const story = (p: Partial<StoryEntry>): StoryEntry => ({ id: `s${++n}`, userId: U, date: TODAY, category: "activity", title: "x", body: "x", wordCount: 20, createdAt: `${p.date ?? TODAY}T0${n % 9}:00:00Z`, ...p });
const play = (p: Partial<ArcadePlay>): ArcadePlay => ({ id: `p${++n}`, userId: U, modeId: "m", category: "language", score: 5, total: 5, passed: true, rewardClaimed: false, date: TODAY, createdAt: `${TODAY}T00:00:00Z`, ...p });

t("cerita: hari menulis, perasaan teratas, perlu diajak ngobrol", () => {
  const s = storyInsights([
    story({ date: "2026-11-22", emotion: "sad", wordCount: 40 }),
    story({ date: "2026-11-21", emotion: "anxious", wordCount: 30 }),
    story({ date: "2026-11-21", emotion: "sad", wordCount: 50 }),
    story({ date: "2026-11-18", emotion: "happy", wordCount: 20, category: "school" }),
    story({ date: "2026-11-12", wordCount: 10 }),
    story({ date: "2026-10-01", wordCount: 99 }),
    { ...story({}), userId: "lain" },
  ], U, TODAY);
  assert.equal(s.week.length, 7);
  assert.equal(s.week[0].date, "2026-11-16");
  assert.equal(s.week[6].date, TODAY);
  assert.equal(s.daysWrittenWeek, 3);
  assert.equal(s.topEmotionWeek, "sad");
  assert.equal(s.heavyWeek, 3);
  assert.equal(s.needsTalk, true);
  assert.equal(s.storiesMonth, 5);
  assert.equal(s.categoryMonth.school, 1);
  assert.equal(s.avgWordsWeek, 35);
  assert.equal(s.avgWordsPrevWeek, 10);
  assert.equal(s.latest?.date, TODAY);
});

t("cerita: satu cerita berat saja belum memicu saran ngobrol", () => {
  const s = storyInsights([story({ emotion: "angry" }), story({ date: "2026-11-20", emotion: "happy" })], U, TODAY);
  assert.equal(s.needsTalk, false);
});

t("cerita kosong", () => {
  const s = storyInsights([], U, TODAY);
  assert.equal(s.daysWrittenWeek, 0);
  assert.equal(s.latest, undefined);
  assert.equal(s.avgWordsWeek, 0);
});

t("games: tingkat lulus minggu ini, terkuat & perlu latihan", () => {
  const cats = ["language", "money", "empathy", "science"] as const;
  const a = arcadeInsights([
    play({ category: "language", passed: true, level: 3 }),
    play({ category: "language", passed: true }),
    play({ category: "money", passed: false }),
    play({ category: "money", passed: true }),
    play({ category: "money", passed: false, date: "2026-11-20" }),
    play({ category: "empathy", passed: true, date: "2026-11-01" }),
  ], U, TODAY, cats);
  assert.equal(a.roundsWeek, 5);
  assert.equal(a.passedWeek, 3);
  assert.equal(a.rateWeek, 60);
  assert.equal(a.daysPlayedWeek, 2);
  assert.equal(a.strongest, "language");
  assert.equal(a.needsPractice, "money");
  assert.deepEqual(a.untried, ["science"]);
  assert.equal(a.byCategory[0].bestLevel, 3);
});

console.log(`\n${pass} lulus, ${fail} gagal`);
if (fail) process.exit(1);

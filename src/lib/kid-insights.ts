/**
 * Ringkasan kegiatan Anak SD untuk orang tua (V6.1). Murni: menerima data, mengembalikan angka & kalimat sederhana.
 *  - Cerita: hari menulis 7 hari terakhir, perasaan yang paling sering, topik, panjang tulisan, tanda perlu diajak ngobrol.
 *  - Games: ronde minggu ini, tingkat lulus, kemampuan terkuat & yang perlu latihan.
 */
import type { ArcadeCategoryId, ArcadePlay, StoryEntry } from "./family-types";
import type { EmotionKey } from "@/components/illustrations/DetectiveAndStoryAssets";

const addDays = (d: string, n: number) => {
  const t = new Date(Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10) + n));
  return t.toISOString().slice(0, 10);
};

export const HEAVY_EMOTIONS: readonly EmotionKey[] = ["sad", "angry", "anxious"];

export interface StoryDay {
  date: string;
  count: number;
  /** Perasaan cerita terakhir hari itu (bila ada). */
  emotion?: EmotionKey;
}

export interface StoryInsights {
  /** 7 hari terakhir, dari yang paling lama ke hari ini. */
  week: StoryDay[];
  daysWrittenWeek: number;
  storiesMonth: number;
  emotionMonth: Partial<Record<EmotionKey, number>>;
  /** Perasaan yang paling sering dalam 7 hari terakhir. */
  topEmotionWeek?: EmotionKey;
  /** Jumlah cerita bernada berat (sedih/marah/cemas) dalam 7 hari terakhir. */
  heavyWeek: number;
  /** true bila ≥ 2 cerita bernada berat dalam 7 hari: sarankan orang tua mengajak ngobrol. */
  needsTalk: boolean;
  categoryMonth: Record<string, number>;
  avgWordsWeek: number;
  avgWordsPrevWeek: number;
  latest?: StoryEntry;
}

export function storyInsights(all: readonly StoryEntry[], userId: string, today: string): StoryInsights {
  const mine = all.filter((s) => s.userId === userId).sort((a, b) => (a.date === b.date ? (a.createdAt < b.createdAt ? 1 : -1) : a.date < b.date ? 1 : -1));
  const weekStart = addDays(today, -6);
  const prevStart = addDays(today, -13);
  const monthStart = addDays(today, -29);
  const week: StoryDay[] = Array.from({ length: 7 }, (_, i) => {
    const date = addDays(weekStart, i);
    const list = mine.filter((s) => s.date === date);
    return { date, count: list.length, emotion: list.find((s) => s.emotion)?.emotion };
  });
  const inWeek = mine.filter((s) => s.date >= weekStart && s.date <= today);
  const inPrev = mine.filter((s) => s.date >= prevStart && s.date < weekStart);
  const inMonth = mine.filter((s) => s.date >= monthStart && s.date <= today);

  const emotionMonth: Partial<Record<EmotionKey, number>> = {};
  for (const s of inMonth) if (s.emotion) emotionMonth[s.emotion] = (emotionMonth[s.emotion] ?? 0) + 1;
  const emotionWeek: Partial<Record<EmotionKey, number>> = {};
  for (const s of inWeek) if (s.emotion) emotionWeek[s.emotion] = (emotionWeek[s.emotion] ?? 0) + 1;
  const topEmotionWeek = (Object.entries(emotionWeek) as [EmotionKey, number][]).sort((a, b) => b[1] - a[1])[0]?.[0];
  const heavyWeek = inWeek.filter((s) => s.emotion && HEAVY_EMOTIONS.includes(s.emotion)).length;

  const categoryMonth: Record<string, number> = {};
  for (const s of inMonth) categoryMonth[s.category] = (categoryMonth[s.category] ?? 0) + 1;
  const avg = (l: StoryEntry[]) => (l.length ? Math.round(l.reduce((t, s) => t + (s.wordCount || 0), 0) / l.length) : 0);

  return {
    week,
    daysWrittenWeek: week.filter((d) => d.count > 0).length,
    storiesMonth: inMonth.length,
    emotionMonth,
    topEmotionWeek,
    heavyWeek,
    needsTalk: heavyWeek >= 2,
    categoryMonth,
    avgWordsWeek: avg(inWeek),
    avgWordsPrevWeek: avg(inPrev),
    latest: mine[0],
  };
}

export interface ArcadeCategoryStat {
  id: ArcadeCategoryId;
  played: number;
  passed: number;
  /** Persen lulus (0–100); 0 bila belum pernah main. */
  rate: number;
  bestLevel: number;
}

export interface ArcadeInsights {
  roundsWeek: number;
  passedWeek: number;
  rateWeek: number;
  daysPlayedWeek: number;
  byCategory: ArcadeCategoryStat[];
  /** Kategori dengan tingkat lulus tertinggi (minimal 2 ronde). */
  strongest?: ArcadeCategoryId;
  /** Kategori dengan tingkat lulus terendah (minimal 2 ronde), bila berbeda dari yang terkuat. */
  needsPractice?: ArcadeCategoryId;
  /** Kategori yang belum pernah dimainkan. */
  untried: ArcadeCategoryId[];
}

export function arcadeInsights(all: readonly ArcadePlay[], userId: string, today: string, categories: readonly ArcadeCategoryId[]): ArcadeInsights {
  const mine = all.filter((p) => p.userId === userId);
  const weekStart = addDays(today, -6);
  const week = mine.filter((p) => p.date >= weekStart && p.date <= today);
  const passedWeek = week.filter((p) => p.passed).length;
  const byCategory: ArcadeCategoryStat[] = categories.map((id) => {
    const list = mine.filter((p) => p.category === id);
    const passed = list.filter((p) => p.passed).length;
    return { id, played: list.length, passed, rate: list.length ? Math.round((passed / list.length) * 100) : 0, bestLevel: list.reduce((m, p) => Math.max(m, p.level ?? 1), 0) };
  });
  const rated = byCategory.filter((c) => c.played >= 2).sort((a, b) => b.rate - a.rate || b.played - a.played);
  const strongest = rated[0]?.id;
  const low = rated[rated.length - 1];
  return {
    roundsWeek: week.length,
    passedWeek,
    rateWeek: week.length ? Math.round((passedWeek / week.length) * 100) : 0,
    daysPlayedWeek: new Set(week.map((p) => p.date)).size,
    byCategory,
    strongest,
    needsPractice: low && low.id !== strongest && low.rate < 80 ? low.id : undefined,
    untried: byCategory.filter((c) => c.played === 0).map((c) => c.id),
  };
}

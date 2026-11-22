"use client";

/**
 * Halaman "Cerita Harian" Supervisor untuk Anak SD (V6.1).
 * Ditulis untuk orang tua: kalimat sederhana di atas, lalu bukti pendukungnya.
 *  1. Kesimpulan minggu ini (ilustrasi buku beranimasi + tiga angka kunci).
 *  2. Tujuh hari terakhir: wajah perasaan per hari.
 *  3. Saran ngobrol bila cerita bernada berat muncul berulang.
 *  4. Perasaan 30 hari, topik cerita, dan daftar cerita lengkap dengan bahan obrolan.
 */
import React, { useMemo, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { useFamilyStore } from "@/store/useFamilyStore";
import type { ProfileData } from "@/store/useBukuDompetStore";
import type { StoryEntry } from "@/lib/family-types";
import { EMOTION_KEYS, EMOTION_LABEL, EmotionWheelIcon } from "@/components/illustrations/DetectiveAndStoryAssets";
import { GlyphInline } from "@/components/illustrations/GlyphIcons";
import { KidMenuArt } from "@/components/schoolchild/KidArt";
import { PlayBuddy } from "@/components/schoolchild/GuideBuddy";
import { HEAVY_EMOTIONS, storyInsights } from "@/lib/kid-insights";
import { STORY_CATEGORIES, STORY_CATEGORY_BY_ID } from "@/lib/story-utils";
import { localDateStr, parseLocalDate, shortDateLabel } from "@/lib/dates";
import { soundEffects } from "@/lib/sound-effects";
import { cn } from "@/lib/utils";

const CARD = "rounded-3xl bg-white border-2 border-[#E6DFD2] border-b-[5px] border-b-[#D4C9B4] p-4 space-y-3 min-w-0";
const EMO_BAR: Record<string, string> = { happy: "bg-[#FFC800]", proud: "bg-[#58CC02]", grateful: "bg-[#38B6FF]", sad: "bg-[#8CA3FF]", angry: "bg-[#FF6B57]", anxious: "bg-[#CE82FF]" };
/** Arti tiap topik bagi orang tua. */
const TOPIC_NOTE: Record<string, string> = {
  activity: "Melatih anak mengingat urutan kegiatan.",
  school: "Menunjukkan pelajaran yang paling nempel.",
  emotion: "Membantu anak menamai perasaannya.",
  imagination: "Melatih kreativitas dan merangkai kata.",
};

function Stat({ label, value, foot, delay }: { label: string; value: React.ReactNode; foot?: React.ReactNode; delay: number }) {
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay, type: "spring", stiffness: 260, damping: 22 }} className="rounded-2xl bg-white/80 border-2 border-[#E3CCFF] p-2.5 min-w-0">
      <p className="text-[10px] font-bold text-[#7A6E65] leading-tight">{label}</p>
      <div className="font-display text-base font-extrabold text-[#3D352E] leading-tight truncate">{value}</div>
      {foot && <div className="text-[10px] font-bold text-[#7A6E65] leading-tight">{foot}</div>}
    </motion.div>
  );
}

export function KidStoryPanel({ user }: { user: ProfileData }) {
  const stories = useFamilyStore((s) => s.stories);
  return <KidStoryView user={user} stories={stories} />;
}

/** Tampilan murni (tanpa store) supaya mudah diuji dan dipratinjau. */
export function KidStoryView({ user, stories }: { user: Pick<ProfileData, "id" | "display_name">; stories: readonly StoryEntry[] }) {
  const today = localDateStr();
  const ins = useMemo(() => storyInsights(stories, user.id, today), [stories, user.id, today]);
  const list = useMemo(() => stories.filter((s) => s.userId === user.id).sort((a, b) => (a.date === b.date ? (a.createdAt < b.createdAt ? 1 : -1) : a.date < b.date ? 1 : -1)), [stories, user.id]);
  const [open, setOpen] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);
  const name = user.display_name;
  const emoMax = Math.max(1, ...EMOTION_KEYS.map((k) => ins.emotionMonth[k] ?? 0));
  const wordTrend = ins.avgWordsPrevWeek > 0 ? ins.avgWordsWeek - ins.avgWordsPrevWeek : 0;

  const headline =
    ins.daysWrittenWeek === 0
      ? `${name} belum menulis cerita minggu ini.`
      : ins.daysWrittenWeek >= 5
        ? `Hebat! ${name} menulis di ${ins.daysWrittenWeek} dari 7 hari terakhir.`
        : `${name} menulis di ${ins.daysWrittenWeek} dari 7 hari terakhir.`;
  const sub = ins.topEmotionWeek
    ? `Perasaan yang paling sering muncul: ${EMOTION_LABEL[ins.topEmotionWeek].toLowerCase()}.`
    : ins.daysWrittenWeek === 0
      ? "Ajak menulis satu cerita pendek sebelum tidur, cukup 3–4 kalimat."
      : "Belum ada cerita yang memilih perasaan minggu ini.";

  return (
    <MotionConfig reducedMotion="user">
      <div className="space-y-4 min-w-0">
        {/* 1. Kesimpulan */}
        <section className="relative overflow-hidden rounded-3xl border-2 border-[#E3CCFF] border-b-[6px] border-b-[#CFA8FF] bg-gradient-to-br from-[#FAF5FF] via-[#FFFDF9] to-[#EEF8FF] p-4 sm:p-5 min-w-0">
          <motion.span aria-hidden className="absolute -right-6 -top-6 w-28 h-28 rounded-full bg-[#E3CCFF]/50" animate={{ scale: [1, 1.08, 1] }} transition={{ duration: 5, repeat: Infinity }} />
          <div className="relative flex items-center gap-3 sm:gap-5 min-w-0">
            <KidMenuArt id="story" active className="w-24 h-24 sm:w-32 sm:h-32 shrink-0" />
            <div className="min-w-0 flex-1 space-y-1">
              <p className="text-[11px] font-extrabold uppercase tracking-wide text-[#8A3FC2]">Minggu ini</p>
              <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#3D352E] leading-snug">{headline}</h2>
              <p className="text-xs font-bold text-[#5E544B] leading-relaxed">{sub}</p>
            </div>
          </div>
          <div className="relative grid grid-cols-3 gap-2 mt-4">
            <Stat delay={0.05} label="Cerita 30 hari" value={ins.storiesMonth} />
            <Stat
              delay={0.12}
              label="Rata-rata kata"
              value={ins.avgWordsWeek}
              foot={wordTrend !== 0 ? <span className={wordTrend > 0 ? "text-[#2E6F00]" : "text-[#C83E2B]"}>{wordTrend > 0 ? "naik" : "turun"} {Math.abs(wordTrend)} dari minggu lalu</span> : "per cerita minggu ini"}
            />
            <Stat delay={0.19} label="Perasaan minggu ini" value={ins.topEmotionWeek ? EMOTION_LABEL[ins.topEmotionWeek] : "—"} />
          </div>
        </section>

        {/* 2. Tujuh hari */}
        <section className={CARD}>
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="font-display text-base font-extrabold text-[#3D352E]">7 hari terakhir</h3>
            <span className="text-[11px] font-bold text-[#7A6E65]">wajah = perasaan di cerita</span>
          </div>
          <ol className="grid grid-cols-7 gap-1.5">
            {ins.week.map((d, i) => {
              const isToday = d.date === today;
              return (
                <motion.li key={d.date} initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.06, type: "spring", stiffness: 300, damping: 18 }} className="flex flex-col items-center gap-1 min-w-0">
                  <span className={cn("w-full aspect-square max-w-[52px] rounded-2xl grid place-items-center border-2", d.count > 0 ? "bg-[#FAF5FF] border-[#E3CCFF]" : "bg-[#FBF8F2] border-dashed border-[#E6DFD2]", isToday && "ring-2 ring-[#38B6FF]")}>
                    {d.emotion ? (
                      <motion.span animate={{ y: [0, -2, 0] }} transition={{ duration: 2.4, repeat: Infinity, delay: i * 0.2 }}>
                        <EmotionWheelIcon emotion={d.emotion} size={30} />
                      </motion.span>
                    ) : d.count > 0 ? (
                      <GlyphInline name="book_open" className="w-5 h-5" />
                    ) : (
                      <span className="w-2 h-2 rounded-full bg-[#D4C9B4]" />
                    )}
                  </span>
                  <span className={cn("text-[10px] font-display font-extrabold capitalize", isToday ? "text-[#1E88E5]" : "text-[#7A6E65]")}>
                    {isToday ? "Hari ini" : parseLocalDate(d.date).toLocaleDateString("id-ID", { weekday: "short" })}
                  </span>
                </motion.li>
              );
            })}
          </ol>
        </section>

        {/* 3. Saran ngobrol */}
        {ins.needsTalk && (
          <section className="rounded-3xl bg-[#FFF2F0] border-2 border-[#FFCDC6] border-b-[5px] border-b-[#FFA89C] p-3 min-w-0">
            <PlayBuddy
              size="sm"
              cheer="think"
              text={`Minggu ini ada ${ins.heavyWeek} cerita bernada ${HEAVY_EMOTIONS.filter((k) => ins.week.some((d) => d.emotion === k)).map((k) => EMOTION_LABEL[k].toLowerCase()).join(" atau ") || "berat"}. Coba ajak ${name} ngobrol santai, misalnya saat makan malam. Dengarkan dulu tanpa menasihati.`}
            />
          </section>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 min-w-0">
          {/* 4. Perasaan 30 hari */}
          <section className={CARD}>
            <h3 className="font-display text-base font-extrabold text-[#3D352E]">Perasaan 30 hari terakhir</h3>
            <div className="space-y-2">
              {EMOTION_KEYS.map((k, i) => {
                const n = ins.emotionMonth[k] ?? 0;
                return (
                  <div key={k} className="flex items-center gap-2 min-w-0">
                    <EmotionWheelIcon emotion={k} size={28} />
                    <span className="w-[4.5rem] text-xs font-display font-extrabold text-[#3D352E] shrink-0">{EMOTION_LABEL[k]}</span>
                    <div className="flex-1 h-3 rounded-full bg-[#F7F3EB] border border-[#E6DFD2] overflow-hidden">
                      <motion.div className={cn("h-full rounded-full", EMO_BAR[k])} initial={{ width: 0 }} animate={{ width: `${(n / emoMax) * 100}%` }} transition={{ delay: 0.1 + i * 0.07, duration: 0.7, ease: "easeOut" }} />
                    </div>
                    <span className="w-5 text-right text-xs font-extrabold tabular-nums text-[#7A6E65]">{n}</span>
                  </div>
                );
              })}
            </div>
            <p className="text-[11px] font-bold text-[#7A6E65] leading-relaxed">Semua perasaan itu wajar. Yang penting anak mau menamainya. Perhatikan bila sedih, marah, atau cemas muncul berhari-hari.</p>
          </section>

          {/* 5. Topik */}
          <section className={CARD}>
            <h3 className="font-display text-base font-extrabold text-[#3D352E]">Topik yang ditulis (30 hari)</h3>
            <ul className="grid grid-cols-2 gap-2">
              {STORY_CATEGORIES.map((c, i) => {
                const n = ins.categoryMonth[c.id] ?? 0;
                return (
                  <motion.li key={c.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }} className={cn("rounded-2xl border-2 p-2.5 min-w-0", n > 0 ? "bg-[#FAF5FF] border-[#E3CCFF]" : "bg-[#FBF8F2] border-[#EFE8DA]")}>
                    <p className="flex items-center gap-1.5 font-display text-xs font-extrabold text-[#3D352E] leading-snug">
                      <GlyphInline name={c.icon} className="w-4 h-4 shrink-0" />
                      <span className="min-w-0">{c.label}</span>
                    </p>
                    <p className="font-display text-lg font-extrabold tabular-nums text-[#8A3FC2] leading-tight">{n} <span className="text-[11px] text-[#7A6E65]">cerita</span></p>
                    <p className="text-[10px] font-bold text-[#7A6E65] leading-snug">{TOPIC_NOTE[c.id]}</p>
                  </motion.li>
                );
              })}
            </ul>
          </section>
        </div>

        {/* 6. Daftar cerita */}
        <section className={CARD}>
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="font-display text-base font-extrabold text-[#3D352E]">Cerita {name}</h3>
            <span className="text-[11px] font-bold text-[#7A6E65]">ketuk untuk membaca</span>
          </div>
          {list.length === 0 ? (
            <p className="p-4 rounded-2xl bg-[#FBF8F2] text-center text-xs font-bold text-[#7A6E65]">Belum ada cerita yang ditulis.</p>
          ) : (
            <ul className="space-y-2">
              {(showAll ? list : list.slice(0, 6)).map((s) => {
                const on = open === s.id;
                const cat = STORY_CATEGORY_BY_ID[s.category];
                return (
                  <li key={s.id} className={cn("rounded-2xl border-2 min-w-0 transition-colors", on ? "bg-[#FFFDF9] border-[#CFA8FF]" : "bg-white border-[#EFE8DA]")}>
                    <button
                      type="button"
                      aria-expanded={on}
                      onClick={() => {
                        soundEffects.tactileClick();
                        setOpen(on ? null : s.id);
                      }}
                      className="w-full flex items-center gap-2.5 p-2.5 text-left cursor-pointer min-w-0"
                    >
                      <span className="w-10 h-10 rounded-xl bg-[#FAF5FF] grid place-items-center shrink-0">
                        {s.emotion ? <EmotionWheelIcon emotion={s.emotion} size={32} /> : <GlyphInline name={cat.icon} className="w-5 h-5" />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-display text-[13px] font-extrabold text-[#3D352E] leading-snug truncate">{s.title}</span>
                        <span className="block text-[11px] font-bold text-[#7A6E65] truncate">
                          {shortDateLabel(s.date)} • {cat.label} • {s.wordCount} kata
                        </span>
                      </span>
                      <motion.span animate={{ rotate: on ? 180 : 0 }} className="shrink-0 text-[#A39A90]">
                        <GlyphInline name="chevron_down" className="w-3.5 h-3.5" />
                      </motion.span>
                    </button>
                    <AnimatePresence initial={false}>
                      {on && (
                        <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                          <div className="px-3 pb-3 space-y-2">
                            <p className="text-xs font-bold text-[#3D352E] leading-relaxed break-words whitespace-pre-line">{s.body}</p>
                            <p className="flex items-start gap-1.5 rounded-xl bg-[#FFFBEB] border-2 border-[#FDE08D] p-2 text-[11px] font-bold text-[#6B4A00] leading-snug">
                              <GlyphInline name="chat" className="w-4 h-4 shrink-0 mt-px" />
                              <span>Bahan obrolan: &ldquo;{cat.prompts[s.title.length % cat.prompts.length]}&rdquo;</span>
                            </p>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </li>
                );
              })}
            </ul>
          )}
          {list.length > 6 && (
            <button type="button" onClick={() => setShowAll((v) => !v)} className="w-full py-2 rounded-xl bg-[#F7F3EB] border-2 border-[#E6DFD2] font-display text-xs font-extrabold text-[#3D352E] cursor-pointer">
              {showAll ? "Tampilkan lebih sedikit" : `Lihat ${list.length - 6} cerita lainnya`}
            </button>
          )}
        </section>
      </div>
    </MotionConfig>
  );
}

"use client";

/**
 * Halaman "Cerita Kamu" (Anak SD): section Tantangan (pemandu cerita), cerita terbaru, dan Roda Perasaan 7 hari.
 */
import React, { useMemo } from "react";
import { GlyphInline } from "@/components/illustrations/GlyphIcons";
import { EmotionWheelIcon, EMOTION_KEYS, EMOTION_LABEL } from "@/components/illustrations/DetectiveAndStoryAssets";
import { CozyCard } from "@/components/ui/CozyPrimitives";
import { StoryGuide } from "@/components/schoolchild/StoryGuide";
import { useFamilyStore } from "@/store/useFamilyStore";
import type { ProfileData } from "@/store/useBukuDompetStore";
import { STORY_CATEGORY_BY_ID } from "@/lib/story-utils";
import { addDaysStr, localDateStr, shortDateLabel } from "@/lib/dates";

export function KidStoryPage({ profile }: { profile: ProfileData }) {
  const stories = useFamilyStore((s) => s.stories);
  const mine = useMemo(() => stories.filter((s) => s.userId === profile.id), [stories, profile.id]);
  const weekStart = addDaysStr(localDateStr(), -6);
  const week = useMemo(() => mine.filter((s) => s.date >= weekStart), [mine, weekStart]);
  const emotionCount = useMemo(() => {
    const map: Record<string, number> = {};
    for (const s of week) if (s.emotion) map[s.emotion] = (map[s.emotion] ?? 0) + 1;
    return map;
  }, [week]);
  const recent = mine.slice(0, 3);

  return (
    <div className="space-y-5 min-w-0">
      <CozyCard tone="white" className="p-4 sm:p-5 space-y-4 min-w-0">
        <div className="min-w-0">
          <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#3D352E] leading-snug">
            <GlyphInline name="pen" /> Tantangan Cerita
          </h2>
          <p className="text-xs font-bold text-[#7A6E65] leading-relaxed">Jawab tiga pertanyaan, dan ceritamu langsung jadi!</p>
        </div>
        <StoryGuide profile={profile} />
      </CozyCard>

      <CozyCard tone="white" className="space-y-3 min-w-0">
        <h3 className="font-display text-lg font-extrabold text-[#3D352E] leading-snug">
          <GlyphInline name="book_open" /> Ceritaku
        </h3>
        {recent.length === 0 ? (
          <p className="p-4 rounded-2xl bg-[#F7F3EB] border-2 border-dashed border-[#D4C9B4] text-sm font-bold text-[#7A6E65] text-center leading-relaxed">
            Belum ada cerita. Cerita pertamamu akan muncul di sini.
          </p>
        ) : (
          <div className="space-y-2.5">
            {recent.map((s) => (
              <article key={s.id} className="rounded-2xl border-2 border-[#E6DFD2] border-b-[4px] border-b-[#D4C9B4] bg-white p-3.5 space-y-1.5 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-2 py-0.5 rounded-full bg-[#EEF8FF] border border-[#BCE3FF] text-[10px] font-display font-extrabold text-[#1565C0]">
                    <GlyphInline name={STORY_CATEGORY_BY_ID[s.category].icon} /> {shortDateLabel(s.date)}
                  </span>
                  {s.emotion && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-display font-extrabold text-[#7A6E65]">
                      <EmotionWheelIcon emotion={s.emotion} size={20} /> {EMOTION_LABEL[s.emotion]}
                    </span>
                  )}
                </div>
                <p className="font-display text-sm font-extrabold text-[#3D352E] leading-snug break-words">{s.title}</p>
                <p className="text-xs font-bold text-[#5E544B] leading-relaxed break-words line-clamp-3">{s.body}</p>
              </article>
            ))}
            {mine.length > recent.length && (
              <p className="text-[11px] font-bold text-[#7A6E65] text-center">Cerita lainnya bisa kamu lihat di Peta, ketuk batu pijakannya.</p>
            )}
          </div>
        )}
      </CozyCard>

      <CozyCard tone="white" className="space-y-3 min-w-0">
        <h3 className="font-display text-lg font-extrabold text-[#3D352E] leading-snug">Roda Perasaan 7 Hari Ini</h3>
        {Object.keys(emotionCount).length > 0 ? (
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {EMOTION_KEYS.map((k) => (
              <div key={k} className="p-2 rounded-2xl bg-[#F7F3EB] border-2 border-[#E6DFD2] flex flex-col items-center gap-0.5 min-w-0">
                <EmotionWheelIcon emotion={k} size={44} />
                <span className="text-[11px] font-display font-extrabold text-[#3D352E]">{EMOTION_LABEL[k]}</span>
                <span className="text-xs font-extrabold tabular-nums text-[#7A6E65]">{emotionCount[k] ?? 0}x</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm font-bold text-[#7A6E65] leading-relaxed">Kerjakan tantangan cerita perasaan supaya Roda Perasaanmu terisi.</p>
        )}
      </CozyCard>
    </div>
  );
}

"use client";

/**
 * Pemandu Cerita (V6) — pengganti formulir "Waktu Cerita" yang lama.
 *
 * Alur lama meminta anak memilih kategori, memilih ide, mengisi judul, lalu menulis 30 kata di satu kotak kosong
 * sambil membaca aturan "kata berbeda". Alur baru: sistem memberi satu TANTANGAN, pet menanyakan tiga hal satu per
 * satu, anak menjawab pendek-pendek (ada awal kalimat yang bisa diketuk), lalu memberi judul. Tiga jawaban digabung
 * menjadi satu cerita dan disimpan lewat `saveStory` yang sama, jadi Streak, Poin, Peta, dan Beranda Keluarga tetap jalan.
 */
import React, { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { GlyphIcon, GlyphInline } from "@/components/illustrations/GlyphIcons";
import { EmotionWheelIcon, EMOTION_KEYS, EMOTION_LABEL, type EmotionKey } from "@/components/illustrations/DetectiveAndStoryAssets";
import { TactileButton } from "@/components/ui/CozyPrimitives";
import { PlayBuddy, type BuddyCheer } from "@/components/schoolchild/GuideBuddy";
import { useFamilyStore } from "@/store/useFamilyStore";
import type { ProfileData } from "@/store/useBukuDompetStore";
import { STORY_REWARD_POINTS, STORY_REWARD_XP } from "@/lib/family-types";
import { STORY_CATEGORY_BY_ID, analyzeStory } from "@/lib/story-utils";
import { WORDS_PER_STEP, challengeFor, joinAnswers } from "@/lib/story-challenges";
import { localDateStr } from "@/lib/dates";
import { useHoldFocus } from "@/lib/ui-focus";
import { soundEffects, fireCozyConfetti } from "@/lib/sound-effects";
import { cn } from "@/lib/utils";

const MAX_ANSWER_CHARS = 500;
const TITLE_STEP = 4;
const DONE_STEP = 5;

const PRAISE = ["Wah, ceritamu seru!", "Bagus sekali! Aku suka.", "Keren! Lanjut ya."];

function StepTrail({ step }: { step: number }) {
  const cells = [1, 2, 3, TITLE_STEP];
  return (
    <ol className="flex items-center justify-center gap-1.5" aria-label={`Langkah ${Math.min(step, TITLE_STEP)} dari 4`}>
      {cells.map((n, i) => {
        const done = step > n;
        const now = step === n;
        return (
          <React.Fragment key={n}>
            {i > 0 && <li aria-hidden="true" className={cn("h-1.5 w-6 sm:w-10 rounded-full", step >= n ? "bg-[#58CC02]" : "bg-[#E6DFD2]")} />}
            <motion.li
              animate={now ? { scale: [1, 1.14, 1] } : { scale: 1 }}
              transition={now ? { duration: 1.4, repeat: Infinity, ease: "easeInOut" } : { duration: 0.2 }}
              className={cn(
                "w-9 h-9 rounded-full border-2 border-b-[4px] flex items-center justify-center font-display text-sm font-extrabold tabular-nums shrink-0",
                done ? "bg-[#58CC02] border-[#46A302] text-white" : now ? "bg-[#FFC800] border-[#E5A400] text-[#4A3500]" : "bg-white border-[#E6DFD2] text-[#B5A99B]"
              )}
            >
              {done ? <GlyphIcon name="check" size={18} /> : n === TITLE_STEP ? <GlyphIcon name="star" size={20} /> : n}
            </motion.li>
          </React.Fragment>
        );
      })}
    </ol>
  );
}

function WordDots({ count }: { count: number }) {
  return (
    <div className="flex items-center gap-1" aria-hidden="true">
      {Array.from({ length: WORDS_PER_STEP }, (_, i) => (
        <motion.span
          key={i}
          animate={{ scale: i < count ? 1 : 0.7 }}
          transition={{ type: "spring", stiffness: 500, damping: 18 }}
          className={cn("h-3 flex-1 rounded-full border", i < count ? "bg-[#58CC02] border-[#46A302]" : "bg-[#F7F3EB] border-[#E6DFD2]")}
        />
      ))}
    </div>
  );
}

export function StoryGuide({ profile, onClose, mapHref = "/app/journey?tab=map" }: { profile: ProfileData; onClose?: () => void; mapHref?: string }) {
  const saveStory = useFamilyStore((s) => s.saveStory);
  const stories = useFamilyStore((s) => s.stories);
  const today = localDateStr();
  const wroteToday = useMemo(() => stories.some((s) => s.userId === profile.id && s.date === today), [stories, profile.id, today]);

  const [shift, setShift] = useState(0);
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<string[]>(["", "", ""]);
  const [title, setTitle] = useState("");
  const [emotion, setEmotion] = useState<EmotionKey | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ rewarded: boolean } | null>(null);
  const [burst, setBurst] = useState(0);
  const areaRef = useRef<HTMLTextAreaElement | null>(null);

  const challenge = useMemo(() => challengeFor(profile.id, today, shift), [profile.id, today, shift]);
  const category = STORY_CATEGORY_BY_ID[challenge.category];
  const needsEmotion = challenge.category === "emotion";
  const body = useMemo(() => joinAnswers(answers), [answers]);
  const analysis = useMemo(() => analyzeStory(body), [body]);

  // Sedang menulis = mode fokus (indikator penyimpanan tidak menutupi tombol).
  useHoldFocus(step >= 1 && step <= TITLE_STEP);

  const qIndex = step - 1;
  const current = step >= 1 && step <= 3 ? challenge.steps[qIndex] : null;
  const answer = current ? answers[qIndex] : "";
  const words = current ? analyzeStory(answer).wordCount : 0;
  const enough = words >= WORDS_PER_STEP;

  const go = (next: number) => {
    soundEffects.tactileClick();
    setError(null);
    setStep(next);
    if (next >= 1 && next <= 3) window.setTimeout(() => areaRef.current?.focus(), 120);
  };

  const setAnswer = (text: string) => {
    const was = analyzeStory(answers[qIndex]).wordCount >= WORDS_PER_STEP;
    const now = analyzeStory(text).wordCount >= WORDS_PER_STEP;
    if (!was && now) {
      setBurst((k) => k + 1);
      soundEffects.arcadeCorrect(1);
    }
    setAnswers((a) => a.map((v, i) => (i === qIndex ? text : v)));
  };

  const reset = (nextShift: number) => {
    setShift(nextShift);
    setStep(0);
    setAnswers(["", "", ""]);
    setTitle("");
    setEmotion(undefined);
    setError(null);
    setDone(null);
  };

  const save = () => {
    setError(null);
    const res = saveStory({
      userId: profile.id,
      category: challenge.category,
      emotion: needsEmotion ? emotion : undefined,
      title: title.trim() || challenge.titleIdeas[0],
      body,
    });
    if (!res.success) {
      soundEffects.detectiveBuzz();
      setError(res.message);
      return;
    }
    soundEffects.comboFanfare();
    fireCozyConfetti("combo");
    setDone({ rewarded: res.rewarded });
    setStep(DONE_STEP);
  };

  /* ───────────── Selesai ───────────── */
  if (step === DONE_STEP && done) {
    return (
      <div className="space-y-4" data-testid="story-success">
        <PlayBuddy size="lg" cheer="yay" burstKey={99} text="Hore! Ceritamu tersimpan. Aku bangga sekali padamu!" />
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-2xl bg-[#FFFBEB] border-2 border-[#FDE08D] border-b-[4px] border-b-[#F5C84C] p-3 text-center">
            <GlyphIcon name="coin" size={34} />
            <p className="font-display text-lg font-extrabold text-[#4A3500] tabular-nums">{done.rewarded ? `+${STORY_REWARD_POINTS} Poin` : "Tersimpan"}</p>
            <p className="text-[11px] font-bold text-[#7A6E65] leading-snug">{done.rewarded ? `dan +${STORY_REWARD_XP} Stage XP` : "Hadiah Poin untuk cerita pertama tiap hari"}</p>
          </div>
          <div className="rounded-2xl bg-[#FFF2F0] border-2 border-[#FFCDC6] border-b-[4px] border-b-[#FFA89C] p-3 text-center">
            <GlyphIcon name="flame" size={34} />
            <p className="font-display text-lg font-extrabold text-[#8F2A1B]">Streak menyala</p>
            <p className="text-[11px] font-bold text-[#7A6E65] leading-snug">Batu pijakan hari ini di Peta terbuka</p>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <Link
            href={mapHref}
            onClick={() => {
              soundEffects.tactileClick();
              onClose?.();
            }}
          >
            <TactileButton variant="matcha" fullWidth>
              <GlyphInline name="map" /> Lihat Peta
            </TactileButton>
          </Link>
          <TactileButton variant="cream" fullWidth onClick={() => reset(shift + 1)}>
            <GlyphInline name="pen" /> Tulis Cerita Lain
          </TactileButton>
        </div>
      </div>
    );
  }

  /* ───────────── Pembuka: tantangan dari sistem ───────────── */
  if (step === 0) {
    return (
      <div className="space-y-4 min-w-0">
        <div className="rounded-3xl bg-[#EEF8FF] border-2 border-[#BCE3FF] border-b-[5px] border-b-[#89CAFF] p-3.5 flex items-center gap-3 min-w-0">
          <motion.span
            key={challenge.id}
            initial={{ scale: 0.5, rotate: -20 }}
            animate={{ scale: 1, rotate: [0, -6, 6, 0], y: [0, -4, 0] }}
            transition={{ scale: { type: "spring", stiffness: 300, damping: 14 }, rotate: { duration: 2.6, repeat: Infinity }, y: { duration: 2.6, repeat: Infinity } }}
            className="shrink-0 w-[72px] h-[72px] rounded-3xl bg-white border-2 border-[#3D352E] border-b-[5px] flex items-center justify-center"
          >
            <GlyphIcon name={challenge.icon} size={48} />
          </motion.span>
          <div className="min-w-0">
            <p className="text-[10px] font-display font-extrabold uppercase tracking-wider text-[#1565C0]">Tantangan cerita hari ini</p>
            <p className="font-display text-xl font-extrabold text-[#3D352E] leading-tight break-words">{challenge.title}</p>
            <p className="text-[11px] font-bold text-[#5E544B]">
              <GlyphInline name={category.icon} /> {category.label}
            </p>
          </div>
        </div>

        <PlayBuddy size="lg" cheer="wow" text={challenge.intro} />

        {needsEmotion && (
          <fieldset className="space-y-2">
            <legend className="font-display text-sm font-extrabold text-[#3D352E] mb-1.5">Ketuk wajah yang cocok dengan perasaanmu</legend>
            <div className="grid grid-cols-3 gap-2">
              {EMOTION_KEYS.map((k) => {
                const on = emotion === k;
                return (
                  <button
                    key={k}
                    type="button"
                    aria-pressed={on}
                    onClick={() => {
                      soundEffects.tactileClick();
                      setEmotion(k);
                    }}
                    className={cn(
                      "flex flex-col items-center gap-1 p-2 rounded-2xl border-2 border-b-[4px] cursor-pointer transition-transform",
                      "focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-[#38B6FF]",
                      on ? "bg-[#E3F4FF] border-[#38B6FF] border-b-[#1E88E5] -translate-y-0.5" : "bg-white border-[#E6DFD2] border-b-[#D4C9B4]"
                    )}
                  >
                    <EmotionWheelIcon emotion={k} size={56} />
                    <span className="text-xs font-display font-extrabold text-[#3D352E]">{EMOTION_LABEL[k]}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>
        )}

        <div className="rounded-2xl bg-[#F7F3EB] border-2 border-[#E6DFD2] p-3 space-y-1.5">
          <p className="text-[11px] font-display font-extrabold uppercase tracking-wider text-[#7A6E65]">Nanti aku tanya 3 hal</p>
          {challenge.steps.map((s, i) => (
            <p key={s.ask} className="flex items-start gap-2 text-xs font-bold text-[#3D352E] leading-snug">
              <span className="shrink-0 w-5 h-5 rounded-full bg-[#FFC800] text-[#4A3500] font-display text-[11px] font-extrabold flex items-center justify-center">{i + 1}</span>
              <span className="min-w-0 break-words">{s.ask}</span>
            </p>
          ))}
        </div>

        {wroteToday && (
          <p className="text-[11px] font-bold text-[#7A6E65] leading-snug text-center">Kamu sudah menulis hari ini. Boleh menulis lagi, tapi hadiah Poin hanya untuk cerita pertama.</p>
        )}

        <div className="space-y-2">
          <TactileButton variant="matcha" size="lg" fullWidth disabled={needsEmotion && !emotion} onClick={() => go(1)}>
            <GlyphInline name="pen" /> Mulai Bercerita
          </TactileButton>
          <TactileButton
            variant="cream"
            size="sm"
            fullWidth
            onClick={() => {
              soundEffects.tactileClick();
              setEmotion(undefined);
              setShift((n) => n + 1);
            }}
          >
            <GlyphInline name="dice" /> Ganti Tantangan
          </TactileButton>
        </div>
      </div>
    );
  }

  /* ───────────── Langkah 1..3: satu pertanyaan per layar ───────────── */
  if (current) {
    const cheer: BuddyCheer = enough ? "yay" : words > 0 ? "think" : "ask";
    return (
      <div className="space-y-3.5 min-w-0">
        <StepTrail step={step} />
        <PlayBuddy size="md" cheer={cheer} burstKey={burst} text={enough ? PRAISE[qIndex % PRAISE.length] : current.ask} />
        {enough && <p className="text-xs font-bold text-[#5E544B] leading-snug">{current.ask}</p>}

        <div className="space-y-2">
          <label htmlFor={`story-step-${step}`} className="sr-only">
            {current.ask}
          </label>
          <textarea
            id={`story-step-${step}`}
            ref={areaRef}
            rows={4}
            maxLength={MAX_ANSWER_CHARS}
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            placeholder={`${current.starter}…`}
            className="w-full px-3.5 py-3 rounded-2xl border-2 border-[#E6DFD2] border-b-[4px] bg-white focus:border-[#38B6FF] focus:outline-none text-base font-bold text-[#3D352E] leading-relaxed resize-none"
          />
          <AnimatePresence initial={false}>
            {answer.trim() === "" && (
              <motion.button
                type="button"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                onClick={() => {
                  soundEffects.tactileClick();
                  setAnswer(current.starter);
                  areaRef.current?.focus();
                }}
                className="w-full text-left px-3 py-2 rounded-2xl bg-[#FFFBEB] border-2 border-dashed border-[#F5C84C] text-xs font-display font-extrabold text-[#4A3500] cursor-pointer overflow-hidden"
              >
                <GlyphInline name="bulb" /> Bingung mulai dari mana? Ketuk: &ldquo;{current.starter}…&rdquo;
              </motion.button>
            )}
          </AnimatePresence>
          <WordDots count={Math.min(words, WORDS_PER_STEP)} />
          <p aria-live="polite" className={cn("text-xs font-extrabold", enough ? "text-[#2E6F00]" : "text-[#7A6E65]")}>
            {enough ? "Cukup! Boleh tambah lagi, atau ketuk Lanjut." : words === 0 ? `Tulis kira-kira ${WORDS_PER_STEP} kata ya.` : `Tulis ${WORDS_PER_STEP - words} kata lagi.`}
          </p>
        </div>

        <div className="grid grid-cols-[auto_1fr] gap-2">
          <TactileButton variant="cream" onClick={() => go(step - 1)}>
            <GlyphInline name="chevron_left" /> Kembali
          </TactileButton>
          <TactileButton variant="matcha" disabled={!enough} onClick={() => go(step + 1)}>
            {step === 3 ? "Selesai Menjawab" : "Lanjut"} <GlyphInline name="arrow_right" />
          </TactileButton>
        </div>
      </div>
    );
  }

  /* ───────────── Langkah 4: judul + simpan ───────────── */
  return (
    <div className="space-y-3.5 min-w-0">
      <StepTrail step={step} />
      <PlayBuddy size="md" cheer="yay" burstKey={burst + 50} text="Ceritamu sudah jadi! Sekarang beri judul ya." />

      <div className="rounded-2xl bg-[#FFFDF9] border-2 border-[#E6DFD2] border-b-[4px] border-b-[#D4C9B4] p-3.5 space-y-1.5">
        <p className="text-[10px] font-display font-extrabold uppercase tracking-wider text-[#7A6E65]">Ceritamu</p>
        <p className="text-sm font-bold text-[#3D352E] leading-relaxed break-words">{body}</p>
      </div>

      <div className="space-y-2">
        <label htmlFor="story-title" className="block font-display text-sm font-extrabold text-[#3D352E]">
          Judul cerita
        </label>
        <input
          id="story-title"
          type="text"
          maxLength={80}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={challenge.titleIdeas[0]}
          className="w-full px-3.5 py-3 rounded-2xl border-2 border-[#E6DFD2] border-b-[4px] bg-white focus:border-[#38B6FF] focus:outline-none font-display font-extrabold text-base text-[#3D352E]"
        />
        <div className="flex flex-wrap gap-1.5">
          {challenge.titleIdeas.map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={title === t}
              onClick={() => {
                soundEffects.tactileClick();
                setTitle(t);
              }}
              className={cn(
                "px-3 py-1.5 rounded-full border-2 border-b-[3px] text-xs font-display font-extrabold cursor-pointer",
                title === t ? "bg-[#FFFBEB] border-[#F5C84C] text-[#4A3500]" : "bg-white border-[#E6DFD2] text-[#3D352E]"
              )}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {(error || !analysis.valid) && (
        <p role="alert" className="text-xs font-extrabold text-[#8F2A1B] bg-[#FFF2F0] border-2 border-[#FFCDC6] rounded-2xl px-3 py-2 leading-snug">
          {error ?? analysis.reason} Ketuk Kembali untuk menambah ceritamu.
        </p>
      )}

      <div className="grid grid-cols-[auto_1fr] gap-2">
        <TactileButton variant="cream" onClick={() => go(3)}>
          <GlyphInline name="chevron_left" /> Kembali
        </TactileButton>
        <TactileButton variant="matcha" size="lg" disabled={!analysis.valid} onClick={save}>
          <GlyphInline name="check_circle" /> Simpan Ceritaku
        </TactileButton>
      </div>
    </div>
  );
}

"use client";

/**
 * Games Belajar (V6) — 49 permainan dalam 4 kategori, 10 level tiap permainan.
 * - Kategori dan permainan tampil sebagai kartu bergambar (maskot mochi beranimasi) supaya anak yang belum
 *   lancar membaca tetap tahu harus mengetuk apa.
 * - Pet anak menemani selama bermain: bersorak saat benar, menyemangati saat salah.
 * - Level & ronde yang sedang berjalan tersimpan (lanjut dari soal terakhir, tidak mengulang).
 * - Hasil ronde lulus menambah Poin/Stage XP dan mengabari Beranda Keluarga lewat `finishArcadeRound`.
 * - Batas ronde & menit per hari (diatur Wali) menjaga waktu layar; sisa jatah selalu terlihat.
 * - Selama lembar permainan terbuka, mode fokus menyembunyikan indikator penyimpanan di pojok layar.
 */
import { GlyphIcon, GlyphInline } from "@/components/illustrations/GlyphIcons";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { useFamilyStore, type ArcadeRoundResult } from "@/store/useFamilyStore";
import type { ProfileData } from "@/store/useBukuDompetStore";
import { ARCADE_CATEGORIES, ARCADE_MODES, ARCADE_MODE_BY_ID, type ArcadeModeDef } from "@/lib/arcade-modes";
import {
  ARCADE_CLEARS_TO_LEVEL_UP,
  ARCADE_DAILY_REWARD_LIMIT,
  ARCADE_LEVEL_NAMES,
  ARCADE_LEVEL_POINTS,
  ARCADE_MAX_LEVEL,
  type ArcadeCategoryId,
  type ArcadeSession,
} from "@/lib/family-types";
import { dailyOf, emptyProgress, formatClock, limitStatus, limitsOf, progressKey } from "@/lib/arcade-progress";
import { localDateStr } from "@/lib/dates";
import { cozyBgm, useCozyBgm } from "@/lib/cozy-bgm";
import { useHoldFocus } from "@/lib/ui-focus";
import { ChunkyProgressBar, CozyCard, TactileButton } from "@/components/ui/CozyPrimitives";
import { CozySheet } from "@/components/ui/CozySheet";
import { fireCozyConfetti, soundEffects } from "@/lib/sound-effects";
import { cn } from "@/lib/utils";
import { CATEGORY_ART, GameArt } from "./KidArt";
import { PlayBuddy, type BuddyCheer } from "./GuideBuddy";
import {
  BreathingExercise,
  ChoiceQuiz,
  KindnessChecklist,
  MemoryMatch,
  OrderChronology,
  SentenceBuilder,
  ThankYouCard,
  ThreeWordStory,
  type EngineProps,
} from "./arcade-engines";

function Engine({ mode, ...props }: EngineProps & { mode: ArcadeModeDef }) {
  switch (mode.engine) {
    case "sentence":
      return <SentenceBuilder {...props} />;
    case "threeword":
      return <ThreeWordStory {...props} />;
    case "breath":
      return <BreathingExercise {...props} />;
    case "kindness":
      return <KindnessChecklist {...props} />;
    case "thanks":
      return <ThankYouCard {...props} />;
    case "memory":
      return <MemoryMatch {...props} />;
    case "order":
      return <OrderChronology {...props} />;
    default:
      return <ChoiceQuiz {...props} />;
  }
}

type Phase = "start" | "play" | "result" | "timeup";

interface RoundOutcome {
  score: number;
  total: number;
  result: ArcadeRoundResult;
}

const TIER_TONES = [
  "bg-[#EFFBE6] border-[#C3EFA4] text-[#2E6F00]",
  "bg-[#E8F6FF] border-[#B5E2FF] text-[#0B5E94]",
  "bg-[#FFFBEB] border-[#FDE08D] text-[#4A3500]",
  "bg-[#FFF2F0] border-[#FFCDC6] text-[#8F2A1B]",
  "bg-[#F8F0FF] border-[#E2C6FF] text-[#8A3FC2]",
] as const;
/** Warna level: dua level berbagi satu warna (hijau → ungu). */
const levelTone = (level: number) => TIER_TONES[Math.min(4, Math.max(0, Math.ceil(level / 2) - 1))];

const CATEGORY_SHORT: Record<ArcadeCategoryId, string> = { language: "Bahasa", money: "Angka & Uang", empathy: "Hati Baik", science: "Sains & Memori" };

const YAY = ["Hebat! Benar!", "Wah, kamu pintar!", "Tepat sekali!", "Keren, lanjutkan!", "Mantap, benar lagi!"];
const OOPS = ["Tidak apa-apa, coba lagi ya!", "Hampir! Kamu pasti bisa.", "Belajar dari salah itu hebat.", "Ayo, soal berikutnya!"];

export function SchoolArcadeHub({ profile }: { profile: ProfileData }) {
  const userId = profile.id;
  const progressMap = useFamilyStore((s) => s.arcadeProgress);
  const sessions = useFamilyStore((s) => s.arcadeSessions);
  const dailyMap = useFamilyStore((s) => s.arcadeDaily);
  const limitsMap = useFamilyStore((s) => s.arcadeLimits);
  const startArcadeRound = useFamilyStore((s) => s.startArcadeRound);
  const saveArcadeStep = useFamilyStore((s) => s.saveArcadeStep);
  const finishArcadeRound = useFamilyStore((s) => s.finishArcadeRound);
  const addArcadeSeconds = useFamilyStore((s) => s.addArcadeSeconds);
  const { isPlaying: musicOn, toggleBgm } = useCozyBgm();

  const [category, setCategory] = useState<ArcadeCategoryId>("language");
  const [hot, setHot] = useState<string | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>("start");
  const [pickedLevel, setPickedLevel] = useState(1);
  const [session, setSession] = useState<ArcadeSession | null>(null);
  const [runKey, setRunKey] = useState(0);
  const [outcome, setOutcome] = useState<RoundOutcome | null>(null);
  const [liveLeft, setLiveLeft] = useState<number | null>(null);
  const [buddy, setBuddy] = useState<{ cheer: BuddyCheer; text: string; key: number }>({ cheer: "idle", text: "Ayo mulai! Aku temani kamu.", key: 0 });
  const lastScoreRef = useRef(0);

  const today = localDateStr();
  const daily = dailyOf(dailyMap[userId], today);
  const limits = limitsOf(limitsMap[userId]);
  const status = limitStatus(daily, limits);
  const activeMode = activeId ? ARCADE_MODE_BY_ID[activeId] : null;
  const modes = ARCADE_MODES.filter((m) => m.category === category);
  const petName = profile.petCustomName || "Pet-mu";

  // Lembar permainan terbuka = mode fokus (indikator penyimpanan disembunyikan).
  useHoldFocus(activeMode !== null);

  const progressOf = useCallback((modeId: string) => progressMap[progressKey(userId, modeId)] ?? emptyProgress(), [progressMap, userId]);
  const participation = activeMode?.engine === "breath" || activeMode?.engine === "kindness" || activeMode?.engine === "thanks";
  const unlockedLevel = activeMode ? progressOf(activeMode.id).level : 1;
  const savedSession = activeMode ? sessions[progressKey(userId, activeMode.id)] : undefined;

  /* ── Pewaktu layar: hitung detik bermain hanya saat tab terlihat, simpan tiap 5 detik ── */
  const pendingRef = useRef(0);
  const warnedRef = useRef(false);
  useEffect(() => {
    if (phase !== "play") return;
    pendingRef.current = 0;
    warnedRef.current = false;
    const flush = () => {
      if (pendingRef.current > 0) {
        addArcadeSeconds(userId, pendingRef.current);
        pendingRef.current = 0;
      }
    };
    const id = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      pendingRef.current += 1;
      if (pendingRef.current >= 5) flush();
      const st = useFamilyStore.getState();
      const left =
        limitStatus(dailyOf(st.arcadeDaily[userId], localDateStr()), limitsOf(st.arcadeLimits[userId])).secondsLeft - pendingRef.current;
      setLiveLeft(Math.max(0, left));
      if (left <= 120 && left > 0 && !warnedRef.current) {
        warnedRef.current = true;
        soundEffects.arcadeTimeWarning();
      }
      if (left <= 0) {
        flush();
        soundEffects.arcadeTryAgain();
        setPhase("timeup");
      }
    }, 1000);
    return () => {
      window.clearInterval(id);
      flush();
    };
  }, [phase, userId, addArcadeSeconds]);

  /* ── Musik: suasana arcade selama tantangan berjalan ── */
  useEffect(() => {
    if (phase === "play" && activeId) cozyBgm.setMode("arcade");
    else cozyBgm.setMode("cozy");
  }, [phase, activeId]);
  useEffect(() => () => cozyBgm.setMode("cozy"), []);

  const open = (id: string) => {
    const key = progressKey(userId, id);
    const prog = progressMap[key] ?? emptyProgress();
    soundEffects.tactileClick();
    setActiveId(id);
    setOutcome(null);
    setLiveLeft(null);
    setSession(null);
    setPickedLevel(sessions[key]?.level ?? prog.level);
    setPhase("start");
  };

  const close = () => {
    setActiveId(null);
    setOutcome(null);
    setSession(null);
    setPhase("start");
  };

  const begin = () => {
    if (!activeMode) return;
    const res = startArcadeRound({ userId, modeId: activeMode.id, level: pickedLevel });
    if (!res.ok) return;
    soundEffects.arcadeStart();
    lastScoreRef.current = res.session.score;
    setBuddy((b) => ({ cheer: "ask", text: res.resumed ? "Kita lanjutkan yang tadi ya!" : "Ayo mulai! Baca pelan-pelan.", key: b.key }));
    setSession(res.session);
    setLiveLeft(null);
    setRunKey((k) => k + 1);
    setPhase("play");
  };

  const onStep = useCallback(
    (answered: number, score: number) => {
      if (!activeId) return;
      saveArcadeStep(userId, activeId, answered, score);
      const right = score > lastScoreRef.current;
      lastScoreRef.current = score;
      setBuddy((b) => ({ cheer: right ? "yay" : "oops", text: (right ? YAY : OOPS)[answered % (right ? YAY.length : OOPS.length)], key: b.key + 1 }));
    },
    [activeId, saveArcadeStep, userId]
  );

  const onFinish = useCallback(
    (score: number, total: number) => {
      if (!activeId) return;
      const result = finishArcadeRound({ userId, modeId: activeId, score, total });
      setOutcome({ score, total, result });
      setPhase("result");
      if (result.levelUp) soundEffects.arcadeLevelUp();
      else if (result.passed) soundEffects.arcadeWin();
      else soundEffects.arcadeTryAgain();
      if (result.passed) fireCozyConfetti();
    },
    [activeId, finishArcadeRound, userId]
  );

  const secondsShown = phase === "play" && liveLeft !== null ? liveLeft : status.secondsLeft;
  const blocked = status.blocked;
  const levelsList = Array.from({ length: ARCADE_MAX_LEVEL }, (_, i) => i + 1);
  const totalChallenges = ARCADE_MODES.length * ARCADE_MAX_LEVEL;

  return (
    <CozyCard tone="white" className="space-y-4 min-w-0">
      <div className="flex items-start justify-between gap-3 flex-wrap min-w-0">
        <div className="min-w-0">
          <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#3D352E] leading-snug break-words">
            <GlyphInline name="gamepad" /> Games Belajar
          </h2>
          <p className="text-xs font-bold text-[#7A6E65] leading-relaxed">
            {ARCADE_MODES.length} permainan, {ARCADE_MAX_LEVEL} level tiap permainan: {totalChallenges} tantangan menunggumu!
          </p>
        </div>
        <button
          type="button"
          onClick={toggleBgm}
          aria-pressed={musicOn}
          className={cn(
            "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-2xl border-2 border-b-[3px] font-display text-xs font-extrabold cursor-pointer shrink-0",
            musicOn ? "bg-[#EFFBE6] border-[#C3EFA4] border-b-[#9ED87A] text-[#2E6F00]" : "bg-white border-[#E6DFD2] border-b-[#D4C9B4] text-[#7A6E65]"
          )}
        >
          <GlyphInline name={musicOn ? "volume_on" : "volume_off"} />
          Musik {musicOn ? "Nyala" : "Mati"}
        </button>
      </div>

      {/* Jatah bermain hari ini */}
      <div
        className={cn("rounded-2xl border-2 p-3 space-y-2.5 min-w-0", blocked ? "bg-[#FFF2F0] border-[#FFCDC6]" : "bg-[#FFFBEB] border-[#FDE08D]")}
        aria-label="Jatah bermain hari ini"
      >
        <div className="grid gap-2.5 grid-cols-2">
          <div className="space-y-1 min-w-0">
            <p className="text-[11px] font-display font-extrabold text-[#4A3500] tabular-nums">
              <GlyphInline name="gamepad" /> Sisa main: {status.roundsLeft} kali
            </p>
            <ChunkyProgressBar value={daily.rounds} max={limits.maxRoundsPerDay} variant={status.roundsLeft === 0 ? "peach" : "honey"} />
          </div>
          <div className="space-y-1 min-w-0">
            <p className="text-[11px] font-display font-extrabold text-[#4A3500] tabular-nums">
              <GlyphInline name="clock" /> Sisa waktu: {formatClock(secondsShown)}
            </p>
            <ChunkyProgressBar value={limits.maxMinutesPerDay * 60 - secondsShown} max={limits.maxMinutesPerDay * 60} variant={status.secondsLeft === 0 ? "peach" : "sky"} />
          </div>
        </div>
        <p className="text-[11px] font-bold text-[#7A6E65] leading-snug break-words">
          {blocked === "time"
            ? "Waktu main hari ini sudah habis. Istirahat dulu ya, besok lanjut lagi!"
            : blocked === "rounds"
              ? "Jatah main hari ini sudah habis. Besok kamu bisa main lagi!"
              : `Hadiah Poin untuk ${ARCADE_DAILY_REWARD_LIMIT} kali lulus pertama tiap hari. Jatah main diatur oleh Wali.`}
        </p>
      </div>

      {/* Kategori: kartu bergambar */}
      <div role="tablist" aria-label="Kategori game" className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {ARCADE_CATEGORIES.map((c) => {
          const on = category === c.id;
          const count = ARCADE_MODES.filter((m) => m.category === c.id).length;
          return (
            <button
              key={c.id}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => {
                soundEffects.tactileClick();
                setCategory(c.id);
              }}
              onPointerEnter={() => setHot(`cat-${c.id}`)}
              onPointerLeave={() => setHot((h) => (h === `cat-${c.id}` ? null : h))}
              style={on ? { borderColor: CATEGORY_ART[c.id].body, borderBottomColor: CATEGORY_ART[c.id].dark, background: CATEGORY_ART[c.id].soft } : undefined}
              className={cn(
                "flex flex-col items-center gap-1 rounded-3xl border-2 border-b-[5px] px-2 pt-2.5 pb-2 cursor-pointer transition-transform min-w-0",
                "focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-[#38B6FF] active:border-b-[2px] active:translate-y-[3px]",
                on ? "-translate-y-0.5" : "bg-white border-[#E6DFD2] border-b-[#D4C9B4] hover:bg-[#FFFDF9]"
              )}
            >
              <GameArt seedKey={c.id} icon={c.icon} category={c.id} active={on || hot === `cat-${c.id}`} size={64} />
              <span className="font-display text-[13px] font-extrabold text-[#3D352E] leading-tight text-center break-words">{CATEGORY_SHORT[c.id]}</span>
              <span className="text-[10px] font-display font-extrabold text-[#7A6E65] tabular-nums">{count} game</span>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {modes.map((m, idx) => {
          const key = progressKey(userId, m.id);
          const prog = progressMap[key] ?? emptyProgress();
          const ses = sessions[key];
          const maxed = prog.level >= ARCADE_MAX_LEVEL;
          return (
            <motion.button
              key={m.id}
              type="button"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(idx * 0.03, 0.3) }}
              onClick={() => open(m.id)}
              onPointerEnter={() => setHot(m.id)}
              onPointerLeave={() => setHot((h) => (h === m.id ? null : h))}
              onFocus={() => setHot(m.id)}
              onBlur={() => setHot((h) => (h === m.id ? null : h))}
              className="text-left rounded-3xl border-2 border-[#E6DFD2] border-b-[5px] border-b-[#D4C9B4] bg-white p-2.5 flex items-center gap-3 min-w-0 cursor-pointer hover:bg-[#FFFDF9] active:border-b-[2px] active:translate-y-[3px] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-[#38B6FF]"
            >
              <GameArt seedKey={m.id} icon={m.icon} category={m.category} active={hot === m.id} size={72} />
              <span className="min-w-0 flex-1 space-y-1">
                <span className="block font-display text-sm font-extrabold text-[#3D352E] leading-snug break-words">{m.title}</span>
                <span className="block text-[11px] font-bold text-[#7A6E65] leading-snug break-words">{m.blurb}</span>
                <span className="flex items-center gap-1.5 flex-wrap">
                  <span className={cn("px-2 py-0.5 rounded-full border-2 text-[10px] font-display font-extrabold tabular-nums", levelTone(prog.level))}>
                    {maxed ? "Level tertinggi!" : `Level ${prog.level} dari ${ARCADE_MAX_LEVEL}`}
                  </span>
                  {ses && ses.index > 0 && (
                    <span className="px-2 py-0.5 rounded-full border-2 border-[#B5E2FF] bg-[#E8F6FF] text-[10px] font-display font-extrabold text-[#0B5E94] tabular-nums">Lanjutkan</span>
                  )}
                </span>
                {/* titik kemajuan level */}
                <span className="flex gap-[3px]" aria-hidden="true">
                  {levelsList.map((l) => (
                    <span key={l} className={cn("h-1.5 flex-1 rounded-full", l < prog.level || (maxed && l === prog.level) ? "bg-[#58CC02]" : l === prog.level ? "bg-[#FFC800]" : "bg-[#E6DFD2]")} />
                  ))}
                </span>
              </span>
            </motion.button>
          );
        })}
      </div>

      <CozySheet
        open={activeMode !== null}
        onOpenChange={(v) => {
          if (!v) close();
        }}
        title={activeMode?.title ?? "Games"}
        description={activeMode?.blurb}
        icon={activeMode ? <GlyphIcon name={activeMode.icon} size={30} /> : undefined}
        maxWidthClass="md:max-w-xl"
      >
        {activeMode && phase === "start" && (
          <div className="space-y-4 py-1">
            <div className="flex items-center gap-3 rounded-3xl border-2 p-3" style={{ background: CATEGORY_ART[activeMode.category].soft, borderColor: CATEGORY_ART[activeMode.category].body }}>
              <GameArt seedKey={activeMode.id} icon={activeMode.icon} category={activeMode.category} active size={92} />
              <div className="min-w-0 space-y-1">
                <p className="font-display text-base font-extrabold text-[#3D352E] leading-snug break-words">{activeMode.blurb}</p>
                <p className="text-[11px] font-bold text-[#5E544B] leading-snug">Jawab benar lebih dari separuh soal supaya lulus dan dapat Poin.</p>
              </div>
            </div>

            <div className="space-y-2">
              <p className="font-display text-sm font-extrabold text-[#3D352E]">Pilih level</p>
              <div className="grid grid-cols-5 gap-1.5">
                {levelsList.map((l) => {
                  const locked = l > unlockedLevel;
                  return (
                    <button
                      key={l}
                      type="button"
                      disabled={locked}
                      aria-pressed={pickedLevel === l}
                      aria-label={locked ? `Level ${l}, masih terkunci` : `Level ${l}, ${ARCADE_LEVEL_NAMES[l]}`}
                      onClick={() => {
                        soundEffects.tactileClick();
                        setPickedLevel(l);
                      }}
                      className={cn(
                        "rounded-2xl border-2 border-b-[4px] py-2 px-0.5 font-display font-extrabold leading-tight flex flex-col items-center gap-0.5 min-w-0",
                        locked
                          ? "bg-[#F7F3EB] border-[#E6DFD2] border-b-[#D4C9B4] text-[#B5A99B] cursor-not-allowed"
                          : pickedLevel === l
                            ? cn(levelTone(l), "cursor-pointer -translate-y-0.5")
                            : "bg-white border-[#E6DFD2] border-b-[#D4C9B4] text-[#7A6E65] cursor-pointer"
                      )}
                    >
                      {locked ? <GlyphInline name="lock" /> : <span className="tabular-nums text-lg">{l}</span>}
                      <span className="text-[8px] sm:text-[10px] truncate max-w-full px-0.5">{ARCADE_LEVEL_NAMES[l]}</span>
                    </button>
                  );
                })}
              </div>
              <p className="text-[11px] font-bold text-[#7A6E65] leading-snug">
                <GlyphInline name="coin" /> Lulus Level {pickedLevel} = <strong className="text-[#4A3500]">{ARCADE_LEVEL_POINTS[pickedLevel]} Poin</strong>. Level berikutnya terbuka setelah lulus {ARCADE_CLEARS_TO_LEVEL_UP} kali
                {participation ? "." : " atau sekali dengan nilai sempurna."}
              </p>
            </div>

            {savedSession && savedSession.index > 0 && savedSession.level === pickedLevel && (
              <p role="status" className="p-2.5 rounded-2xl bg-[#E8F6FF] border-2 border-[#B5E2FF] text-xs font-bold text-[#0B5E94] leading-snug">
                Tadi kamu berhenti setelah {savedSession.index} soal di Level {savedSession.level}. Kita lanjut dari sana, soal tidak diulang.
              </p>
            )}
            {savedSession && savedSession.level !== pickedLevel && (
              <p role="status" className="p-2.5 rounded-2xl bg-[#FFFBEB] border-2 border-[#FDE08D] text-xs font-bold text-[#4A3500] leading-snug">
                Ada permainan Level {savedSession.level} yang belum selesai. Memilih level lain akan menggantinya.
              </p>
            )}
            {blocked && (
              <p role="status" className="p-2.5 rounded-2xl bg-[#FFF2F0] border-2 border-[#FFCDC6] text-xs font-bold text-[#8F2A1B] leading-snug">
                {blocked === "time" ? "Waktu main hari ini sudah habis. Besok lanjut lagi ya!" : "Jatah main hari ini sudah habis. Besok lanjut lagi ya!"}
              </p>
            )}
            <TactileButton variant="matcha" size="lg" fullWidth disabled={Boolean(blocked)} onClick={begin}>
              {savedSession && savedSession.index > 0 && savedSession.level === pickedLevel ? "Lanjutkan Bermain" : `Mulai Level ${pickedLevel}`}
            </TactileButton>
          </div>
        )}

        {activeMode && phase === "play" && session && (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className={cn("px-2.5 py-1 rounded-full border-2 text-[11px] font-display font-extrabold tabular-nums", levelTone(session.level))}>
                Level {session.level} • {ARCADE_LEVEL_NAMES[session.level]}
              </span>
              <span
                className={cn(
                  "px-2.5 py-1 rounded-full border-2 text-[11px] font-display font-extrabold tabular-nums",
                  secondsShown <= 120 ? "bg-[#FFF2F0] border-[#FFCDC6] text-[#8F2A1B]" : "bg-[#F7F3EB] border-[#E6DFD2] text-[#7A6E65]"
                )}
                role="timer"
                aria-label="Sisa waktu bermain hari ini"
              >
                <GlyphInline name="clock" /> {formatClock(secondsShown)}
              </span>
            </div>
            <PlayBuddy text={buddy.text} cheer={buddy.cheer} burstKey={buddy.key} size="sm" />
            <Engine
              key={`${activeMode.id}-${session.level}-${session.cursor}-${runKey}`}
              mode={activeMode}
              modeId={activeMode.id}
              level={session.level}
              seed={session.seed}
              cursor={session.cursor}
              initialIndex={session.index}
              initialScore={session.score}
              onStep={onStep}
              onFinish={onFinish}
            />
          </div>
        )}

        {activeMode && phase === "timeup" && (
          <div className="space-y-4 py-2">
            <PlayBuddy cheer="sleepy" size="lg" text="Waktu main hari ini sudah habis. Yuk istirahatkan mata dulu!" />
            <p className="text-xs font-bold text-[#7A6E65] leading-relaxed text-center">Permainan tadi tersimpan. Besok kamu bisa lanjut dari soal terakhir.</p>
            <TactileButton variant="matcha" fullWidth onClick={close}>
              Oke, Istirahat
            </TactileButton>
          </div>
        )}

        {activeMode && phase === "result" && outcome && (
          <ResultView
            petName={petName}
            outcome={outcome}
            blocked={blocked}
            onAgain={() => {
              setOutcome(null);
              setPickedLevel(outcome.result.newLevel);
              setPhase("start");
            }}
            onClose={close}
          />
        )}
      </CozySheet>
    </CozyCard>
  );
}

function ResultView({
  petName,
  outcome,
  blocked,
  onAgain,
  onClose,
}: {
  petName: string;
  outcome: RoundOutcome;
  blocked: "rounds" | "time" | null;
  onAgain: () => void;
  onClose: () => void;
}) {
  const { result, score, total } = outcome;
  const stars = total > 0 ? (score === total ? 3 : score / total >= 0.8 ? 2 : result.passed ? 1 : 0) : 0;
  return (
    <div className="space-y-4 py-2">
      <PlayBuddy
        size="lg"
        cheer={result.levelUp ? "wow" : result.passed ? "yay" : "oops"}
        burstKey={1}
        text={result.levelUp ? `Hore! Kamu naik ke Level ${result.newLevel}!` : result.passed ? `Kamu lulus! ${petName} bangga sekali.` : "Hampir berhasil! Coba sekali lagi, soalnya akan berganti."}
      />
      <div className="flex items-center justify-center gap-2" aria-label={`${stars} dari 3 bintang`}>
        {[1, 2, 3].map((n) => (
          <motion.span
            key={n}
            initial={{ scale: 0, rotate: -40 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ delay: 0.15 * n, type: "spring", stiffness: 320, damping: 12 }}
            className={cn("inline-flex", n > stars && "opacity-25 grayscale")}
          >
            <GlyphIcon name="star" size={n === 2 ? 60 : 46} />
          </motion.span>
        ))}
      </div>
      <p className="text-center font-display text-2xl font-extrabold text-[#58CC02] tabular-nums">
        Benar {score} dari {total}
      </p>
      {result.rewarded && (
        <p role="status" className="p-3 rounded-2xl bg-[#FFFBEB] border-2 border-[#FDE08D] border-b-[4px] border-b-[#F5C84C] text-center font-display text-lg font-extrabold text-[#4A3500] tabular-nums">
          <GlyphInline name="coin" /> +{result.points} Poin <span className="text-sm">&amp; +{result.xp} Stage XP</span>
        </p>
      )}
      {result.rewardCapped && (
        <p role="status" className="p-2.5 rounded-2xl bg-[#F7F3EB] border-2 border-[#E6DFD2] text-xs font-bold text-[#7A6E65] leading-snug">
          Kamu lulus! Hadiah Poin hari ini sudah penuh ({ARCADE_DAILY_REWARD_LIMIT} kali), tapi kemajuan levelmu tetap tersimpan.
        </p>
      )}
      {blocked && (
        <p role="status" className="p-2.5 rounded-2xl bg-[#FFF2F0] border-2 border-[#FFCDC6] text-xs font-bold text-[#8F2A1B] leading-snug">
          {blocked === "time" ? "Waktu main hari ini sudah habis. Besok lanjut lagi ya!" : "Jatah main hari ini sudah habis. Besok lanjut lagi ya!"}
        </p>
      )}
      <div className="grid grid-cols-2 gap-2">
        <TactileButton variant="cream" disabled={Boolean(blocked)} onClick={onAgain}>
          Main Lagi
        </TactileButton>
        <TactileButton variant="matcha" onClick={onClose}>
          Selesai
        </TactileButton>
      </div>
    </div>
  );
}

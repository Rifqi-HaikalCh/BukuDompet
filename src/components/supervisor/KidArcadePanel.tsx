"use client";

/**
 * Halaman "Games Belajar" Supervisor untuk Anak SD (V6.1).
 * Ditulis untuk orang tua: apa yang dilatih, seberapa lancar, dan berapa lama anak bermain.
 *  1. Kesimpulan minggu ini (ilustrasi stik game beranimasi + kemampuan terkuat & yang perlu latihan).
 *  2. Waktu main hari ini: dua cincin (ronde & menit) dan pengaturan batasnya.
 *  3. Empat kemampuan yang dilatih, masing-masing dengan arti sederhana dan tingkat lulus.
 *  4. Level tertinggi per permainan dan ronde terakhir.
 */
import React, { useMemo } from "react";
import { MotionConfig, motion } from "framer-motion";
import { useFamilyStore } from "@/store/useFamilyStore";
import type { ProfileData } from "@/store/useBukuDompetStore";
import { GlyphInline } from "@/components/illustrations/GlyphIcons";
import { CATEGORY_ART, KidMenuArt } from "@/components/schoolchild/KidArt";
import { ARCADE_CATEGORIES, ARCADE_MODE_BY_ID } from "@/lib/arcade-modes";
import { ARCADE_LEVEL_NAMES, ARCADE_LIMIT_MINUTE_OPTIONS, ARCADE_LIMIT_ROUND_OPTIONS, type ArcadeCategoryId, type ArcadeDaily, type ArcadeLimits, type ArcadeModeProgress, type ArcadePlay } from "@/lib/family-types";
import { dailyOf, formatClock, limitsOf } from "@/lib/arcade-progress";
import { arcadeInsights } from "@/lib/kid-insights";
import { localDateStr, shortDateLabel } from "@/lib/dates";
import { cn } from "@/lib/utils";

const CARD = "rounded-3xl bg-white border-2 border-[#E6DFD2] border-b-[5px] border-b-[#D4C9B4] p-4 space-y-3 min-w-0";
/** Arti tiap kategori bagi orang tua. */
const SKILL_NOTE: Record<ArcadeCategoryId, string> = {
  language: "Membaca, ejaan, menyusun kalimat, dan kosakata bahasa Inggris dasar.",
  money: "Mengenal uang, menghitung kembalian, dan berpikir runtut.",
  empathy: "Memahami perasaan orang lain, sopan santun, dan memilih sikap yang baik.",
  science: "Daya ingat, pengetahuan alam sederhana, dan ide kreatif.",
};
const catLabel = (id: ArcadeCategoryId) => ARCADE_CATEGORIES.find((c) => c.id === id)?.label ?? id;

function Ring({ value, max, label, display, color }: { value: number; max: number; label: string; display: string; color: string }) {
  const r = 30;
  const c = 2 * Math.PI * r;
  const ratio = max > 0 ? Math.min(1, value / max) : 0;
  const stroke = ratio >= 1 ? "#FF6B57" : ratio >= 0.8 ? "#FFC800" : color;
  return (
    <div className="flex flex-col items-center gap-1 min-w-0">
      <svg viewBox="0 0 76 76" className="w-24 h-24" role="img" aria-label={`${label}: ${display}`}>
        <circle cx={38} cy={38} r={r} fill="none" stroke="#F2EDE4" strokeWidth={9} />
        <motion.circle cx={38} cy={38} r={r} fill="none" stroke={stroke} strokeWidth={9} strokeLinecap="round" transform="rotate(-90 38 38)" strokeDasharray={c} initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c * (1 - ratio) }} transition={{ duration: 0.9, ease: "easeOut" }} />
        <text x={38} y={36} textAnchor="middle" className="font-display" fontSize={14} fontWeight={800} fill="#3D352E">{Math.round(ratio * 100)}%</text>
        <text x={38} y={50} textAnchor="middle" fontSize={8} fontWeight={700} fill="#7A6E65">terpakai</text>
      </svg>
      <p className="font-display text-xs font-extrabold text-[#3D352E] text-center leading-tight">{label}</p>
      <p className="text-[11px] font-bold text-[#7A6E65] tabular-nums text-center leading-tight">{display}</p>
    </div>
  );
}

export function KidArcadePanel({ user }: { user: ProfileData }) {
  const plays = useFamilyStore((s) => s.arcadePlays);
  const arcadeDaily = useFamilyStore((s) => s.arcadeDaily);
  const arcadeLimits = useFamilyStore((s) => s.arcadeLimits);
  const arcadeProgress = useFamilyStore((s) => s.arcadeProgress);
  const setArcadeLimits = useFamilyStore((s) => s.setArcadeLimits);
  return <KidArcadeView user={user} plays={plays} arcadeDaily={arcadeDaily} arcadeLimits={arcadeLimits} arcadeProgress={arcadeProgress} setArcadeLimits={setArcadeLimits} />;
}

/** Tampilan murni (tanpa store) supaya mudah diuji dan dipratinjau. */
export function KidArcadeView({
  user,
  plays,
  arcadeDaily,
  arcadeLimits,
  arcadeProgress,
  setArcadeLimits,
}: {
  user: Pick<ProfileData, "id" | "display_name">;
  plays: readonly ArcadePlay[];
  arcadeDaily: Record<string, ArcadeDaily | undefined>;
  arcadeLimits: Record<string, ArcadeLimits | undefined>;
  arcadeProgress: Record<string, ArcadeModeProgress>;
  setArcadeLimits: (userId: string, limits: ArcadeLimits) => void;
}) {
  const today = localDateStr();
  const name = user.display_name;

  const ins = useMemo(() => arcadeInsights(plays, user.id, today, ARCADE_CATEGORIES.map((c) => c.id)), [plays, user.id, today]);
  const recent = useMemo(() => plays.filter((p) => p.userId === user.id).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)).slice(0, 6), [plays, user.id]);
  const limits = limitsOf(arcadeLimits[user.id]);
  const usage = dailyOf(arcadeDaily[user.id], today);
  const topLevels = useMemo(
    () =>
      Object.entries(arcadeProgress)
        .filter(([k, v]) => k.startsWith(`${user.id}|`) && v.level > 1)
        .map(([k, v]) => ({ modeId: k.slice(user.id.length + 1), level: v.level }))
        .sort((a, b) => b.level - a.level)
        .slice(0, 6),
    [arcadeProgress, user.id]
  );
  const select = "w-full px-2.5 py-1.5 rounded-xl border-2 border-[#E6DFD2] border-b-[3px] border-b-[#D4C9B4] bg-white font-display text-xs font-extrabold text-[#3D352E] cursor-pointer";

  const headline =
    ins.roundsWeek === 0
      ? `${name} belum bermain games minggu ini.`
      : `${name} bermain ${ins.roundsWeek} ronde di ${ins.daysPlayedWeek} hari, dan lulus ${ins.passedWeek} ronde (${ins.rateWeek}%).`;

  return (
    <MotionConfig reducedMotion="user">
      <div className="space-y-4 min-w-0">
        {/* 1. Kesimpulan */}
        <section className="relative overflow-hidden rounded-3xl border-2 border-[#BCE3FF] border-b-[6px] border-b-[#8CCBFF] bg-gradient-to-br from-[#EEF8FF] via-[#FFFDF9] to-[#FFFBEB] p-4 sm:p-5 min-w-0">
          <motion.span aria-hidden className="absolute -left-8 -bottom-10 w-32 h-32 rounded-full bg-[#BCE3FF]/50" animate={{ scale: [1, 1.1, 1] }} transition={{ duration: 6, repeat: Infinity }} />
          <div className="relative flex items-center gap-3 sm:gap-5 min-w-0">
            <KidMenuArt id="games" active className="w-24 h-24 sm:w-32 sm:h-32 shrink-0" />
            <div className="min-w-0 flex-1 space-y-2">
              <p className="text-[11px] font-extrabold uppercase tracking-wide text-[#1E6FB8]">Minggu ini</p>
              <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#3D352E] leading-snug">{headline}</h2>
              <div className="flex flex-wrap gap-1.5">
                {ins.strongest && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#EFFBE6] border-2 border-[#C3EFA4] text-[11px] font-display font-extrabold text-[#2E6F00]">
                    <GlyphInline name="star" className="w-3.5 h-3.5" /> Paling lancar: {catLabel(ins.strongest)}
                  </span>
                )}
                {ins.needsPractice && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FFFBEB] border-2 border-[#FDE08D] text-[11px] font-display font-extrabold text-[#6B4A00]">
                    <GlyphInline name="bulb" className="w-3.5 h-3.5" /> Perlu latihan: {catLabel(ins.needsPractice)}
                  </span>
                )}
              </div>
            </div>
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] gap-4 min-w-0">
          {/* 2. Waktu main */}
          <section className={CARD}>
            <h3 className="font-display text-base font-extrabold text-[#3D352E]">Waktu main hari ini</h3>
            <div className="grid grid-cols-2 gap-2">
              <Ring value={usage.rounds} max={limits.maxRoundsPerDay} label="Ronde" display={`${usage.rounds} dari ${limits.maxRoundsPerDay}`} color="#38B6FF" />
              <Ring value={usage.seconds} max={limits.maxMinutesPerDay * 60} label="Durasi" display={`${formatClock(usage.seconds)} dari ${limits.maxMinutesPerDay} menit`} color="#58CC02" />
            </div>
            <div className="rounded-2xl bg-[#FFFBEB] border-2 border-[#FDE08D] p-3 space-y-2">
              <p className="font-display text-xs font-extrabold text-[#4A3500]">Atur batas main harian</p>
              <div className="grid grid-cols-2 gap-2">
                <label className="space-y-1 text-[11px] font-bold text-[#7A6E65]">
                  <span>Maks. ronde</span>
                  <select className={select} value={limits.maxRoundsPerDay} onChange={(e) => setArcadeLimits(user.id, { ...limits, maxRoundsPerDay: Number(e.target.value) })}>
                    {ARCADE_LIMIT_ROUND_OPTIONS.map((n) => (
                      <option key={n} value={n}>{n} ronde</option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1 text-[11px] font-bold text-[#7A6E65]">
                  <span>Maks. waktu</span>
                  <select className={select} value={limits.maxMinutesPerDay} onChange={(e) => setArcadeLimits(user.id, { ...limits, maxMinutesPerDay: Number(e.target.value) })}>
                    {ARCADE_LIMIT_MINUTE_OPTIONS.map((n) => (
                      <option key={n} value={n}>{n} menit</option>
                    ))}
                  </select>
                </label>
              </div>
              <p className="text-[10px] font-bold text-[#7A6E65] leading-snug">Saat batas tercapai, games terkunci sampai besok.</p>
            </div>
          </section>

          {/* 3. Kemampuan */}
          <section className={CARD}>
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="font-display text-base font-extrabold text-[#3D352E]">Kemampuan yang dilatih</h3>
              <span className="text-[11px] font-bold text-[#7A6E65]">lulus = skor 60% ke atas</span>
            </div>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {ins.byCategory.map((c, i) => {
                const meta = ARCADE_CATEGORIES.find((x) => x.id === c.id)!;
                const art = CATEGORY_ART[c.id];
                const tag = c.played === 0 ? { t: "Belum dicoba", cls: "bg-[#F2EDE4] text-[#7A6E65]" } : c.id === ins.strongest ? { t: "Paling lancar", cls: "bg-[#58CC02] text-white" } : c.id === ins.needsPractice ? { t: "Perlu latihan", cls: "bg-[#FFC800] text-[#4A3500]" } : null;
                return (
                  <motion.li key={c.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }} className="rounded-2xl border-2 p-3 space-y-1.5 min-w-0" style={{ background: art.soft, borderColor: art.body }}>
                    <div className="flex items-center gap-2 min-w-0">
                      <motion.span className="w-9 h-9 rounded-xl grid place-items-center shrink-0 bg-white border-2" style={{ borderColor: art.body }} animate={{ rotate: [0, -6, 6, 0] }} transition={{ duration: 3, repeat: Infinity, delay: i * 0.4 }}>
                        <GlyphInline name={meta.icon} className="w-5 h-5" />
                      </motion.span>
                      <p className="font-display text-xs font-extrabold text-[#3D352E] leading-snug flex-1 min-w-0">{meta.label}</p>
                      {tag && <span className={cn("shrink-0 px-1.5 py-0.5 rounded-md text-[9px] font-extrabold", tag.cls)}>{tag.t}</span>}
                    </div>
                    <p className="text-[10px] font-bold text-[#5E544B] leading-snug">{SKILL_NOTE[c.id]}</p>
                    <div className="h-2.5 rounded-full bg-white border border-[#E6DFD2] overflow-hidden" role="img" aria-label={`Lulus ${c.rate} persen`}>
                      <motion.div className="h-full rounded-full" style={{ background: art.dark }} initial={{ width: 0 }} animate={{ width: `${c.rate}%` }} transition={{ delay: 0.2 + i * 0.08, duration: 0.8, ease: "easeOut" }} />
                    </div>
                    <p className="text-[11px] font-extrabold tabular-nums text-[#3D352E]">
                      {c.played === 0 ? "Belum ada ronde" : `Lulus ${c.passed} dari ${c.played} ronde • ${c.rate}%`}
                      {c.bestLevel > 1 && <span className="text-[#7A6E65]"> • Level {c.bestLevel} ({ARCADE_LEVEL_NAMES[c.bestLevel]})</span>}
                    </p>
                  </motion.li>
                );
              })}
            </ul>
          </section>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 min-w-0">
          {/* 4a. Level */}
          <section className={CARD}>
            <h3 className="font-display text-base font-extrabold text-[#3D352E]">Level tertinggi</h3>
            {topLevels.length === 0 ? (
              <p className="text-xs font-bold text-[#7A6E65] leading-relaxed">Semua permainan masih di Level 1 (Tunas). Level naik setelah {name} lulus beberapa ronde di level yang sama.</p>
            ) : (
              <ul className="space-y-1.5">
                {topLevels.map((t, i) => (
                  <li key={t.modeId} className="flex items-center gap-2 min-w-0">
                    <span className="flex-1 min-w-0 text-xs font-display font-extrabold text-[#3D352E] truncate">{ARCADE_MODE_BY_ID[t.modeId]?.title ?? t.modeId}</span>
                    <div className="w-24 h-2 rounded-full bg-[#F2EDE4] overflow-hidden shrink-0">
                      <motion.div className="h-full rounded-full bg-[#CE82FF]" initial={{ width: 0 }} animate={{ width: `${t.level * 10}%` }} transition={{ delay: i * 0.06, duration: 0.6 }} />
                    </div>
                    <span className="w-24 text-right text-[11px] font-extrabold text-[#8A3FC2] shrink-0">Lv {t.level} • {ARCADE_LEVEL_NAMES[t.level]}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* 4b. Ronde terakhir */}
          <section className={CARD}>
            <h3 className="font-display text-base font-extrabold text-[#3D352E]">Ronde terakhir</h3>
            {recent.length === 0 ? (
              <p className="text-xs font-bold text-[#7A6E65]">Belum ada ronde yang dimainkan.</p>
            ) : (
              <ul className="divide-y divide-[#F3EEE4]">
                {recent.map((p) => {
                  const mode = ARCADE_MODE_BY_ID[p.modeId];
                  return (
                    <li key={p.id} className="flex items-center gap-2 py-1.5 min-w-0">
                      <span className="w-7 h-7 rounded-lg grid place-items-center shrink-0" style={{ background: CATEGORY_ART[p.category]?.soft ?? "#F7F3EB" }}>
                        {mode && <GlyphInline name={mode.icon} className="w-4 h-4" />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-xs font-display font-extrabold text-[#3D352E] truncate">{mode?.title ?? p.modeId}</span>
                        <span className="block text-[10px] font-bold text-[#7A6E65]">{shortDateLabel(p.date)}{p.level ? ` • Level ${p.level}` : ""}</span>
                      </span>
                      <span className={cn("shrink-0 px-2 py-0.5 rounded-full text-[11px] font-extrabold tabular-nums", p.passed ? "bg-[#EFFBE6] text-[#2E6F00]" : "bg-[#FFF2F0] text-[#C83E2B]")}>
                        {p.score}/{p.total} {p.passed ? "lulus" : "coba lagi"}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </div>
    </MotionConfig>
  );
}

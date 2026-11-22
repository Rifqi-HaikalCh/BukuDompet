"use client";

/**
 * Kartu ringkasan anak di Portal Pemantauan (V6.1, dirancang ulang):
 *  1. Panggung bergambar: langit dengan awan & kilau yang bergerak, pet anak di atas bukit kecil, dan balon kata
 *     yang merangkum kondisi hari ini dalam satu kalimat.
 *  2. Tiga angka bergambar: sisa uang bulan ini (dengan bar), pemakaian hari ini dibanding batas aman (cincin), dan
 *     tabungan wajib (celengan).
 *     Anak SD (tidak mencatat kas) mendapat tiga angka sendiri: hari menulis cerita, perasaan minggu ini,
 *     dan waktu main games hari ini.
 *  3. Kirim semangat: kartu pos kecil; saat terkirim, hati-hati beterbangan.
 */
import React, { useEffect, useMemo, useState } from "react";
import { useFamilyStore } from "@/store/useFamilyStore";
import { EMOTION_LABEL, EmotionWheelIcon } from "@/components/illustrations/DetectiveAndStoryAssets";
import { storyInsights } from "@/lib/kid-insights";
import { dailyOf, limitsOf } from "@/lib/arcade-progress";
import { localDateStr } from "@/lib/dates";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { RollingNumber, TactileButton, formatRupiah } from "@/components/ui/CozyPrimitives";
import { GlyphInline } from "@/components/illustrations/GlyphIcons";
import { Heart } from "@/components/illustrations/UiGlyphs";
import { CustomizablePetAvatar } from "@/components/illustrations/PetAvatarSystem";
import { CozyIcon } from "@/components/illustrations/CozyIcons";
import { useFinanceContext } from "@/lib/use-finance";
import { soundEffects } from "@/lib/sound-effects";
import { cn } from "@/lib/utils";
import type { ProfileData } from "@/store/useBukuDompetStore";
import type { analyzeSpendingDetective } from "@/lib/spending-detective";

type Report = ReturnType<typeof analyzeSpendingDetective>;

export interface ChildSummaryCardProps {
  user: ProfileData;
  assignedUsers: ProfileData[];
  isKid: boolean;
  report: Report;
  petName: string;
  stage: number;
  level: number;
  onPick: (id: string) => void;
  onSwap: () => void;
  cheer: { note: string; setNote: (v: string) => void; already: boolean; count: number; message: string | null; onSend: () => void };
}

/* ───────────── Panggung: langit, awan, kilau, bukit ───────────── */

function Cloud({ className, delay = 0, dur = 26 }: { className?: string; delay?: number; dur?: number }) {
  return (
    <motion.svg
      viewBox="0 0 80 32"
      className={cn("absolute", className)}
      aria-hidden="true"
      initial={{ x: "-30%" }}
      animate={{ x: ["-30%", "130%"] }}
      transition={{ duration: dur, repeat: Infinity, ease: "linear", delay }}
    >
      <path d="M14 28 H66 a10 10 0 0 0 -2 -19.6 A14 14 0 0 0 38 6 A11 11 0 0 0 18 12 A8 8 0 0 0 14 28Z" fill="#FFFFFF" opacity={0.9} />
    </motion.svg>
  );
}

function Sparkle({ x, y, delay, size = 10 }: { x: string; y: string; delay: number; size?: number }) {
  return (
    <motion.svg
      viewBox="0 0 20 20"
      className="absolute"
      style={{ left: x, top: y, width: size, height: size }}
      aria-hidden="true"
      animate={{ scale: [0, 1, 0], rotate: [0, 90, 180], opacity: [0, 1, 0] }}
      transition={{ duration: 2.4, repeat: Infinity, delay, ease: "easeInOut" }}
    >
      <path d="M10 0 L12.4 7.6 L20 10 L12.4 12.4 L10 20 L7.6 12.4 L0 10 L7.6 7.6Z" fill="#FFC800" />
    </motion.svg>
  );
}

function Stage({ children, bubble, tone }: { children: React.ReactNode; bubble: string; tone: "good" | "warn" | "bad" | "calm" }) {
  const sky = { good: "from-[#D8F1FF] via-[#EAF8FF] to-[#FFF8E6]", warn: "from-[#FFF1C9] via-[#FFF8E6] to-[#FFFDF5]", bad: "from-[#FFE1DA] via-[#FFF1EC] to-[#FFFBF7]", calm: "from-[#E9E4FF] via-[#F4F1FF] to-[#FFF8F0]" }[tone];
  return (
    <div className={cn("relative overflow-hidden rounded-[22px] bg-gradient-to-b border-2 border-[#DCEBF5] h-44 sm:h-48", sky)}>
      {/* matahari berputar pelan */}
      <motion.svg viewBox="0 0 60 60" className="absolute -top-3 -right-3 w-20 h-20" aria-hidden="true" animate={{ rotate: 360 }} transition={{ duration: 40, repeat: Infinity, ease: "linear" }}>
        {Array.from({ length: 8 }).map((_, k) => (
          <path key={k} d="M30 2 V10" stroke="#FFC800" strokeWidth={3} strokeLinecap="round" transform={`rotate(${k * 45} 30 30)`} />
        ))}
        <circle cx={30} cy={30} r={13} fill="#FFD84D" stroke="#F5B400" strokeWidth={2} />
      </motion.svg>
      <Cloud className="top-4 w-20" dur={30} />
      <Cloud className="top-12 w-14 opacity-80" dur={22} delay={-11} />
      <Sparkle x="12%" y="18%" delay={0} />
      <Sparkle x="58%" y="12%" delay={0.8} size={8} />
      <Sparkle x="84%" y="52%" delay={1.6} />
      {/* bukit */}
      <svg viewBox="0 0 400 60" preserveAspectRatio="none" className="absolute bottom-0 left-0 w-full h-12" aria-hidden="true">
        <path d="M0 34 Q80 6 170 26 T400 18 V60 H0Z" fill="#BDEB98" />
        <path d="M0 44 Q120 24 230 40 T400 34 V60 H0Z" fill="#9ED87A" />
      </svg>
      {/* bunga kecil bergoyang */}
      {[14, 72, 90].map((left, k) => (
        <motion.svg key={left} viewBox="0 0 16 24" className="absolute bottom-2 w-3 h-5" style={{ left: `${left}%`, transformOrigin: "50% 100%" }} aria-hidden="true" animate={{ rotate: [-8, 8, -8] }} transition={{ duration: 2.6 + k * 0.4, repeat: Infinity, ease: "easeInOut" }}>
          <path d="M8 24 V10" stroke="#4E9A2A" strokeWidth={2} />
          <circle cx={8} cy={7} r={5} fill={["#FF8FA3", "#FFC800", "#CE82FF"][k]} />
          <circle cx={8} cy={7} r={2} fill="#FFF6D8" />
        </motion.svg>
      ))}
      {/* pet + balon kata */}
      <div className="absolute inset-x-0 bottom-3 flex items-end justify-center gap-2 px-3">
        <motion.div className="w-28 h-32 shrink-0" animate={{ y: [0, -6, 0] }} transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}>
          {children}
        </motion.div>
        <AnimatePresence mode="wait">
          <motion.div
            key={bubble}
            initial={{ opacity: 0, scale: 0.6, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.6 }}
            transition={{ type: "spring", stiffness: 320, damping: 18, delay: 0.25 }}
            className="relative mb-14 sm:mb-20 max-w-[55%] sm:max-w-[46%] rounded-2xl rounded-bl-md bg-white border-2 border-[#3D352E] px-3 py-2 shadow-[3px_3px_0_#3D352E]"
          >
            <p className="font-display text-[12px] sm:text-sm font-extrabold text-[#3D352E] leading-snug">{bubble}</p>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

/* ───────────── Angka bergambar ───────────── */

function Ring({ ratio, color }: { ratio: number; color: string }) {
  const r = 17;
  const c = 2 * Math.PI * r;
  const p = Math.min(1, Math.max(0, ratio));
  return (
    <svg viewBox="0 0 44 44" className="w-12 h-12 -rotate-90 shrink-0" aria-hidden="true">
      <circle cx={22} cy={22} r={r} fill="none" stroke="#F1EBDF" strokeWidth={6} />
      <motion.circle cx={22} cy={22} r={r} fill="none" stroke={color} strokeWidth={6} strokeLinecap="round" strokeDasharray={c} initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c * (1 - p) }} transition={{ duration: 1.1, ease: "easeOut", delay: 0.2 }} />
    </svg>
  );
}

function StatTile({ tone, icon, label, value, foot, delay }: { tone: string; icon: React.ReactNode; label: string; value: React.ReactNode; foot?: React.ReactNode; delay: number }) {
  return (
    <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay, type: "spring", stiffness: 260, damping: 22 }} whileHover={{ y: -3 }} className={cn("rounded-2xl border-2 border-b-[4px] p-3 flex items-center gap-3 min-w-0", tone)}>
      {icon}
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-bold text-[#7A6E65] leading-tight">{label}</p>
        <div className="font-display text-base sm:text-lg font-extrabold tabular-nums text-[#3D352E] leading-tight truncate">{value}</div>
        {foot}
      </div>
    </motion.div>
  );
}

/* ───────────── Hati beterbangan saat semangat terkirim ───────────── */

function HeartBurst({ burst }: { burst: number }) {
  return (
    <AnimatePresence>
      {burst > 0 && (
        <motion.div key={burst} className="pointer-events-none absolute inset-0" initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={{ duration: 1.6, delay: 0.6 }}>
          {Array.from({ length: 7 }).map((_, k) => (
            <motion.span key={k} className="absolute bottom-6 text-[#FF6F91]" style={{ left: `${12 + k * 12}%` }} initial={{ y: 0, scale: 0.4, opacity: 1 }} animate={{ y: -70 - (k % 3) * 18, scale: 1, rotate: (k % 2 ? 1 : -1) * 20 }} transition={{ duration: 1.2, delay: k * 0.05, ease: "easeOut" }}>
              <Heart className="w-4 h-4 fill-current" />
            </motion.span>
          ))}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Tiga angka Anak SD: cerita 7 hari, perasaan minggu ini, waktu main hari ini. */
function KidStats({ user }: { user: ProfileData }) {
  const stories = useFamilyStore((s) => s.stories);
  const arcadeDaily = useFamilyStore((s) => s.arcadeDaily);
  const arcadeLimits = useFamilyStore((s) => s.arcadeLimits);
  const today = localDateStr();
  const ins = useMemo(() => storyInsights(stories, user.id, today), [stories, user.id, today]);
  const usage = dailyOf(arcadeDaily[user.id], today);
  const limits = limitsOf(arcadeLimits[user.id]);
  const minutes = Math.round(usage.seconds / 60);
  const playRatio = limits.maxMinutesPerDay > 0 ? usage.seconds / (limits.maxMinutesPerDay * 60) : 0;
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
      <StatTile
        delay={0.05}
        tone="bg-[#FAF5FF] border-[#E3CCFF] border-b-[#CFA8FF]"
        icon={
          <motion.span className="shrink-0" animate={{ y: [0, -3, 0] }} transition={{ duration: 2, repeat: Infinity }}>
            <CozyIcon name="missions_scroll" size={42} />
          </motion.span>
        }
        label="Menulis cerita"
        value={`${ins.daysWrittenWeek} dari 7 hari`}
        foot={
          <div className="mt-1 flex gap-0.5" aria-hidden>
            {ins.week.map((d) => (
              <span key={d.date} className={cn("h-2 flex-1 rounded-full", d.count > 0 ? "bg-[#CE82FF]" : "bg-white border border-[#E3CCFF]")} />
            ))}
          </div>
        }
      />
      <StatTile
        delay={0.12}
        tone={ins.needsTalk ? "bg-[#FFF5F2] border-[#FFCDC6] border-b-[#F2A99E]" : "bg-[#FFFCF0] border-[#FDE08D] border-b-[#F5C84C]"}
        icon={
          ins.topEmotionWeek ? (
            <motion.span className="shrink-0" animate={{ rotate: [0, -6, 6, 0] }} transition={{ duration: 2.6, repeat: Infinity }}>
              <EmotionWheelIcon emotion={ins.topEmotionWeek} size={42} />
            </motion.span>
          ) : (
            <CozyIcon name="parent_heart" size={42} />
          )
        }
        label="Perasaan minggu ini"
        value={ins.topEmotionWeek ? EMOTION_LABEL[ins.topEmotionWeek] : "Belum ada"}
        foot={<p className={cn("text-[11px] font-bold", ins.needsTalk ? "text-[#B0321F]" : "text-[#5E544B]")}>{ins.needsTalk ? "Ada cerita berat, ajak ngobrol" : "dari cerita yang ditulis"}</p>}
      />
      <StatTile
        delay={0.19}
        tone={playRatio >= 1 ? "bg-[#FFF5F2] border-[#FFCDC6] border-b-[#F2A99E]" : "bg-[#F4FAFF] border-[#CFE8FB] border-b-[#8CCBFF]"}
        icon={<Ring ratio={playRatio} color={playRatio >= 1 ? "#FF6B57" : playRatio >= 0.8 ? "#FFB400" : "#38B6FF"} />}
        label="Main games hari ini"
        value={`${minutes} menit`}
        foot={<p className="text-[11px] font-bold tabular-nums text-[#5E544B]">batas {limits.maxMinutesPerDay} menit • {usage.rounds}/{limits.maxRoundsPerDay} ronde</p>}
      />
    </div>
  );
}

export function ChildSummaryCard({ user, assignedUsers, isKid, report, petName, stage, onPick, onSwap, cheer }: ChildSummaryCardProps) {
  const ctx = useFinanceContext(isKid ? undefined : user.id);
  const [burst, setBurst] = useState(0);
  const [lastMsg, setLastMsg] = useState<string | null>(null);

  // Hati beterbangan setiap kali ada pesan berhasil terkirim.
  useEffect(() => {
    if (cheer.message && cheer.message !== lastMsg) {
      setLastMsg(cheer.message);
      if (cheer.already) setBurst((b) => b + 1);
    }
  }, [cheer.message, cheer.already, lastMsg]);

  const allowance = Math.max(1, report.monthlyAllowance);
  const left = report.remainingTotalBalanceThisMonth;
  const leftRatio = Math.max(0, left) / allowance;
  const todayRatio = report.dssl > 0 ? report.todayTotalSpend / report.dssl : 0;
  const saving = ctx?.budget.mandatorySavingsTarget ?? report.monthlySavingTarget;

  const status: "good" | "warn" | "bad" | "calm" = isKid ? "calm" : todayRatio > 1 ? "bad" : todayRatio > 0.8 ? "warn" : "good";
  const bubble = isKid
    ? `Halo! Aku ${petName}. Yuk lihat cerita & celenganku!`
    : report.todayTotalSpend === 0
      ? "Hari ini belum ada belanja. Hemat!"
      : todayRatio > 1
        ? `Wah, hari ini lewat batas aman ${formatRupiah(report.todayTotalSpend - report.dssl)}.`
        : todayRatio > 0.8
          ? "Hampir sampai batas aman hari ini."
          : "Belanja hari ini masih aman!";

  return (
    <MotionConfig reducedMotion="user">
      <section aria-label={`Ringkasan ${user.display_name}`} className="rounded-3xl bg-white border-2 border-[#E6DFD2] border-b-[6px] border-b-[#D4C9B4] p-3 sm:p-4 space-y-3 min-w-0">
        <div className="grid gap-3 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] items-stretch">
          <Stage bubble={bubble} tone={status}>
            <CustomizablePetAvatar species={user.activeSpecies || "chubby_cat"} stage={stage as never} mood={report.petMood} customName={petName} equippedAccessories={user.equippedAccessories} className="w-full h-full" />
          </Stage>

          <div className="flex flex-col justify-center gap-3 min-w-0">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
                <h1 className="font-display text-2xl font-extrabold text-[#3D352E] leading-tight break-words">{user.display_name}</h1>
                <span className="px-2 py-0.5 rounded-full bg-[#EEF8FF] text-[#1E88E5] text-[11px] font-extrabold">{isKid ? "Anak SD" : "Remaja/Dewasa"}</span>
                <motion.span initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FFF3C4] border-2 border-[#FDE08D] text-xs font-display font-extrabold text-[#8A6A00]">
                  <CozyIcon name="flame_streak" size={18} animated /> Streak {user.current_streak} hari
                </motion.span>
              </div>
            </div>

            {/* Ganti anak: chip nama bila memantau lebih dari satu */}
            <div className="flex flex-wrap items-center gap-1.5">
              {assignedUsers.length > 1 &&
                assignedUsers.map((u) => {
                  const on = u.id === user.id;
                  return (
                    <button
                      key={u.id}
                      type="button"
                      aria-pressed={on}
                      onClick={() => {
                        if (on) return;
                        soundEffects.tactileClick();
                        onPick(u.id);
                      }}
                      className={cn(
                        "px-3 py-1.5 rounded-full border-2 border-b-[3px] font-display text-xs font-extrabold cursor-pointer transition-colors",
                        on ? "bg-[#38B6FF] border-[#1E88E5] text-white" : "bg-[#F7F3EB] border-[#E6DFD2] text-[#3D352E] hover:bg-white"
                      )}
                    >
                      {u.display_name}
                    </button>
                  );
                })}
              <button type="button" onClick={onSwap} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white border-2 border-dashed border-[#BCE3FF] font-display text-xs font-extrabold text-[#1E88E5] cursor-pointer hover:bg-[#F4FAFF]">
                <GlyphInline name="swap" className="w-4 h-4" /> Ganti anak
              </button>
            </div>

            {isKid && (
              <p className="text-xs font-bold text-[#7A6E65] leading-relaxed">
                {user.display_name} bersama {petName} menulis cerita harian dan belajar mengelola celengan. Pilih menu di bawah untuk melihat rinciannya.
              </p>
            )}
          </div>
        </div>

        {!isKid && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <StatTile
              delay={0.05}
              tone="bg-[#F3FBEC] border-[#CDEFB3] border-b-[#9ED87A]"
              icon={
                <motion.span className="shrink-0" animate={{ y: [0, -3, 0] }} transition={{ duration: 2, repeat: Infinity }}>
                  <CozyIcon name="wallet_cozy" size={42} />
                </motion.span>
              }
              label="Sisa anggaran bulan ini"
              value={<RollingNumber value={left} prefix="Rp" isCurrency />}
              foot={
                <div className="mt-1 h-2 rounded-full bg-white border border-[#CDEFB3] overflow-hidden">
                  <motion.div className={cn("h-full rounded-full", leftRatio < 0.2 ? "bg-[#FF8B7B]" : leftRatio < 0.4 ? "bg-[#FFC800]" : "bg-[#58CC02]")} initial={{ width: 0 }} animate={{ width: `${Math.min(100, leftRatio * 100)}%` }} transition={{ duration: 1, ease: "easeOut", delay: 0.2 }} />
                </div>
              }
            />
            <StatTile
              delay={0.12}
              tone={todayRatio > 1 ? "bg-[#FFF5F2] border-[#FFCDC6] border-b-[#F2A99E]" : "bg-[#F4FAFF] border-[#CFE8FB] border-b-[#8CCBFF]"}
              icon={<Ring ratio={todayRatio} color={todayRatio > 1 ? "#FF6B57" : todayRatio > 0.8 ? "#FFB400" : "#38B6FF"} />}
              label="Batas aman per hari"
              value={formatRupiah(report.dssl)}
              foot={<p className={cn("text-[11px] font-bold tabular-nums", todayRatio > 1 ? "text-[#B0321F]" : "text-[#5E544B]")}>terpakai hari ini {formatRupiah(report.todayTotalSpend)}</p>}
            />
            <StatTile
              delay={0.19}
              tone="bg-[#FFF5F8] border-[#FFD3DD] border-b-[#FF8FA3]"
              icon={
                <motion.span className="shrink-0" style={{ transformOrigin: "50% 100%" }} animate={{ rotate: [0, -6, 6, 0] }} transition={{ duration: 2.4, repeat: Infinity, repeatDelay: 1 }}>
                  <CozyIcon name="piggy_bank" size={42} />
                </motion.span>
              }
              label="Tabungan wajib"
              value={formatRupiah(saving)}
              foot={<p className="text-[11px] font-bold text-[#5E544B]">disisihkan tiap bulan</p>}
            />
          </div>
        )}

        {isKid && <KidStats user={user} />}

        {/* Kirim semangat: kartu pos */}
        <div className="relative overflow-hidden rounded-2xl bg-[#FFFBEB] border-2 border-[#FDE08D] border-b-[4px] border-b-[#F5C84C] p-3">
          <div aria-hidden className="absolute inset-x-0 top-0 h-1.5 bg-[repeating-linear-gradient(90deg,#FF8FA3_0_10px,transparent_10px_16px,#38B6FF_16px_26px,transparent_26px_32px)] opacity-70" />
          <HeartBurst burst={burst} />
          <div className="flex items-center gap-3">
            <motion.span className="hidden sm:grid w-12 h-12 shrink-0 place-items-center rounded-xl bg-white border-2 border-dashed border-[#FF8FA3] text-[#FF6F91]" animate={{ rotate: [-4, 4, -4] }} transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}>
              <Heart className="w-6 h-6 fill-current" />
            </motion.span>
            <div className="flex-1 min-w-0 space-y-2">
              <p className="text-xs font-display font-extrabold text-[#8A6A00]">Kirim semangat untuk {user.display_name}</p>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={cheer.note}
                  onChange={(e) => cheer.setNote(e.target.value)}
                  placeholder="Pesan semangat singkat..."
                  aria-label="Pesan semangat"
                  className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-white border-2 border-[#FDE08D] text-xs font-bold text-[#3D352E] focus:outline-none focus:border-[#F5C84C]"
                />
                <TactileButton variant={cheer.already ? "white" : "honey"} size="md" onClick={cheer.onSend}>
                  <Heart className="w-4 h-4 fill-current shrink-0" />
                  <span>{cheer.already ? `Kirim Lagi (${cheer.count}x)` : "Kirim Stiker"}</span>
                </TactileButton>
              </div>
            </div>
          </div>
          {cheer.message && <p className="mt-2 text-xs font-extrabold text-[#2E6F00]">{cheer.message}</p>}
        </div>
      </section>
    </MotionConfig>
  );
}

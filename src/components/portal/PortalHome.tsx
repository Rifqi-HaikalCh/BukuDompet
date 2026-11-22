"use client";

/**
 * Portal (V5.7, dirancang ulang V5.9) — layar pertama setelah masuk. Satu pertanyaan: "mau ke mana?".
 *  - Hero bergaya taman: langit, awan melayang, koin berayun, pet berdiri di bukit, sapaan + status hari ini.
 *  - Strip minggu: 7 hari, mana yang sudah dicatat (motivasi streak).
 *  - Lima kartu ruang berwarna: Kas (besar, dengan ringkasan uang), Chat (pratinjau pesan), Postingan, Pet, Misi.
 *    Tiap kartu punya ilustrasi beranimasi (`PortalCardArt`) yang makin heboh saat kartunya disorot.
 */
import React, { useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { CustomizablePetAvatar, GROWTH_STAGE_META, type PetMood } from "@/components/illustrations/PetAvatarSystem";
import { CozyIcon } from "@/components/illustrations/CozyIcons";
import { Snowflake } from "@/components/illustrations/UiGlyphs";
import { ChunkyProgressBar, TactileButton, formatRupiah } from "@/components/ui/CozyPrimitives";
import { TitleBadge } from "@/components/badges/TitleBadge";
import { PortalCardArt } from "@/components/portal/PortalCardArt";
import { FamilyAvatar } from "@/components/family/FamilyAvatar";
import { identityColorFor } from "@/components/family/identity-colors";
import { useNotificationCount } from "@/components/family/FamilyNotifications";
import { useBukuDompetStore } from "@/store/useBukuDompetStore";
import { shortName, useFamilyStore } from "@/store/useFamilyStore";
import { SECTIONS, SECTION_ORDER } from "@/lib/nav-sections";
import { useQuestState } from "@/lib/use-quest-state";
import { useViewedUser } from "@/lib/use-viewed-user";
import { GROWTH_STAGE_TARGETS } from "@/lib/spending-detective";
import { addDaysStr, localDateStr, startOfWeekStr } from "@/lib/dates";
import { soundEffects } from "@/lib/sound-effects";
import { cn } from "@/lib/utils";

function greeting(): string {
  const h = new Date().getHours();
  if (h < 11) return "Selamat pagi";
  if (h < 15) return "Selamat siang";
  if (h < 19) return "Selamat sore";
  return "Selamat malam";
}

const DAY_LETTER = ["S", "S", "R", "K", "J", "S", "M"];

/** Latar langit: matahari, awan melayang, bukit hijau, dan (khusus Anak SD) koin-koin kecil yang berayun. */
function Scene({ coins }: { coins: boolean }) {
  return (
    <div aria-hidden="true" className="absolute inset-0 overflow-hidden rounded-[inherit]">
      <div className="absolute inset-0 bg-gradient-to-b from-[#A8E0FF] via-[#D6F1FF] to-[#FFF4D6]" />
      <motion.div className="absolute -top-8 right-6 w-28 h-28 rounded-full bg-[#FFE27A] opacity-90" animate={{ scale: [1, 1.06, 1] }} transition={{ duration: 5, repeat: Infinity }} />
      <div className="absolute -top-6 right-4 w-32 h-32 rounded-full bg-[#FFE27A]/40" />
      {[
        { top: "10%", left: "6%", w: 90, d: 26 },
        { top: "26%", left: "58%", w: 120, d: 34 },
        { top: "6%", left: "34%", w: 70, d: 30 },
      ].map((c, i) => (
        <motion.svg key={i} viewBox="0 0 120 50" className="absolute" style={{ top: c.top, left: c.left, width: c.w }} animate={{ x: [0, 24, 0] }} transition={{ duration: c.d, repeat: Infinity, ease: "easeInOut" }}>
          <path d="M20 40 Q4 40 6 28 Q8 18 22 20 Q26 6 44 8 Q58 -2 72 10 Q92 6 96 22 Q114 22 112 34 Q110 42 98 40Z" fill="#fff" opacity={0.92} />
        </motion.svg>
      ))}
      <svg viewBox="0 0 400 120" preserveAspectRatio="none" className="absolute bottom-0 left-0 w-full h-[46%]">
        <path d="M0 70 Q80 20 170 60 T400 40 V120 H0Z" fill="#B6EC8A" />
        <path d="M0 92 Q100 52 210 84 T400 74 V120 H0Z" fill="#8EDB5A" />
      </svg>
      {coins && [
        { left: "12%", top: "52%", d: 3.2 },
        { left: "46%", top: "40%", d: 4.1 },
        { left: "86%", top: "56%", d: 3.6 },
      ].map((c, i) => (
        <motion.div key={i} className="absolute" style={{ left: c.left, top: c.top }} animate={{ y: [0, -10, 0], rotateY: [0, 180, 360] }} transition={{ duration: c.d, repeat: Infinity, delay: i * 0.5 }}>
          <CozyIcon name="coin_rupiah" size={22} />
        </motion.div>
      ))}
    </div>
  );
}

export function PortalHome() {
  const { profile, isKid, petName, report, userTransactions } = useViewedUser();
  const setTransactionDrawerOpen = useBukuDompetStore((s) => s.setTransactionDrawerOpen);
  const setStoryModalOpen = useBukuDompetStore((s) => s.setStoryModalOpen);
  const triggerActionLoading = useBukuDompetStore((s) => s.triggerActionLoading);
  const profiles = useBukuDompetStore((s) => s.profiles);
  const stories = useFamilyStore((s) => s.stories);
  const chat = useFamilyStore((s) => s.chat);
  const quest = useQuestState(profile);
  const notifCount = useNotificationCount(profile.id);
  // Kartu ruang yang sedang disorot / difokuskan: ilustrasinya bergerak lebih heboh.
  const [hot, setHot] = useState<string | null>(null);

  const today = localDateStr();
  const isCold = Boolean(profile.isColdStreakMode);
  const stage = Math.min(8, Math.max(1, profile.currentStage || 1)) as 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  const stageMeta = GROWTH_STAGE_META[stage] ?? GROWTH_STAGE_META[1];
  const stageTarget = GROWTH_STAGE_TARGETS[stage];
  const petMood: PetMood = isCold ? "shivering_cold" : report.petMood;
  const claimable = quest.claimableCount + quest.claimableMedals;

  // 7 hari minggu ini: mana yang sudah ada catatan (kas non-tabungan, bukan catatan tanggal lampau) / cerita
  const week = useMemo(() => {
    const start = startOfWeekStr(today);
    const days = Array.from({ length: 7 }, (_, i) => addDaysStr(start, i));
    const done = new Set<string>();
    if (isKid) {
      for (const s of stories) if (s.userId === profile.id) done.add(s.date);
    } else {
      for (const t of userTransactions) if (t.type !== "saving" && !t.backdated) done.add(t.transaction_date);
    }
    return days.map((d) => ({ d, done: done.has(d), future: d > today, today: d === today }));
  }, [today, isKid, stories, userTransactions, profile.id]);
  const recordedToday = week.find((w) => w.today)?.done ?? false;

  const lastChat = chat.length > 0 ? chat[chat.length - 1] : undefined;
  const lastAuthor = lastChat ? profiles.find((p) => p.id === lastChat.authorId) : undefined;
  const allIds = useMemo(() => profiles.map((p) => p.id), [profiles]);

  const speech = isCold
    ? `Brrr... streak-mu padam dan ${petName} kedinginan. ${isKid ? "Tulis satu cerita" : "Catat kas"} hari ini ya!`
    : isKid
    ? recordedToday
      ? `Ceritamu hari ini keren! ${petName} bangga sama kamu.`
      : `Halo! Aku ${petName}. Yuk tulis ceritamu hari ini!`
    : recordedToday
    ? `Mantap! Hari ini sudah tercatat. Sisa jatah amanmu ${formatRupiah(report.remainingDailySafeSpend)}.`
    : `Halo! Aku ${petName}. Jangan lupa catat kas hari ini ya.`;

  const primary = () => {
    soundEffects.tactileClick();
    if (isKid) setStoryModalOpen(true);
    else setTransactionDrawerOpen(true);
  };
  const go = () => {
    soundEffects.tactileClick();
    triggerActionLoading(6000);
  };
  const who = isKid ? "kid" : "adult";
  const dailyUsed = report.dssl > 0 ? Math.min(report.dssl, report.todayTotalSpend) : 0;

  const container = { hidden: {}, show: { transition: { staggerChildren: 0.07 } } };
  const item = { hidden: { opacity: 0, y: 18, scale: 0.97 }, show: { opacity: 1, y: 0, scale: 1, transition: { type: "spring" as const, stiffness: 240, damping: 20 } } };

  return (
    <div className="space-y-5 min-w-0">
      {/* ───────── Hero ───────── */}
      <section aria-label="Sapaan" className="relative rounded-[2rem] border-2 border-[#BCE3FF] border-b-[6px] border-b-[#89CAFF] overflow-hidden min-h-[19rem]">
        <Scene coins={isKid} />
        <div className="relative p-4 sm:p-6 grid grid-cols-[minmax(0,1fr)_auto] gap-3 items-end h-full">
          <div className="min-w-0 space-y-3 self-start">
            <div className="min-w-0">
              <p className="text-sm font-bold text-[#12527F]">{greeting()},</p>
              <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#12324D] leading-tight break-words">{shortName(profile.display_name)}!</h1>
              <TitleBadge profileId={profile.id} size="xs" className="mt-1.5" />
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className={cn("inline-flex items-center gap-1.5 px-3 py-1.5 rounded-2xl border-2 border-b-[3px] text-sm font-display font-extrabold tabular-nums", isCold ? "bg-[#EBF3F9] border-[#B8D4E8] text-[#1B4F7A]" : "bg-white border-[#FDE08D] text-[#4A3500]")}>
                {isCold ? <Snowflake className="w-5 h-5" aria-hidden="true" /> : <CozyIcon name="flame_streak" size={22} animated />}
                {profile.current_streak} hari
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-[#FFC800] border-b-[3px] border-b-[#E5A400] text-sm font-display font-extrabold tabular-nums text-[#4A3500]">
                <CozyIcon name="coin_rupiah" size={20} />
                {profile.points_balance.toLocaleString("id-ID")}
              </span>
            </div>
            <div className="relative max-w-[17rem] rounded-2xl rounded-bl-md bg-white/95 border-2 border-[#E6DFD2] px-3.5 py-2.5 text-xs sm:text-sm font-bold text-[#3D352E] leading-relaxed shadow-sm">
              {speech}
            </div>
          </div>
          <div className="w-32 h-40 sm:w-44 sm:h-52 shrink-0 -mb-1">
            <motion.div animate={{ y: [0, -6, 0] }} transition={{ duration: 3.4, repeat: Infinity, ease: "easeInOut" }} className="w-full h-full">
              <CustomizablePetAvatar species={profile.activeSpecies || "chubby_cat"} stage={stage} mood={petMood} customName={petName} equippedAccessories={profile.equippedAccessories} className="w-full h-full drop-shadow-md" />
            </motion.div>
          </div>
        </div>
        <div className="relative px-4 sm:px-6 pb-4 sm:pb-5 space-y-3">
          <TactileButton variant="matcha" size="lg" fullWidth onClick={primary}>
            <CozyIcon name="plus_record" size={26} />
            {isKid ? "Tulis Cerita Hari Ini" : "Catat Kas"}
          </TactileButton>
          {!isKid && <p className="text-center text-[11px] font-bold text-[#12527F]">Lupa mencatat? Kamu bisa memilih tanggal yang terlewat saat mencatat.</p>}
        </div>
      </section>

      {/* ───────── Strip minggu ───────── */}
      <section aria-label="Catatan minggu ini" className="rounded-3xl bg-white border-2 border-[#E6DFD2] border-b-[5px] border-b-[#D4C9B4] p-3.5 sm:p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <p className="font-display text-sm font-extrabold text-[#3D352E]">Minggu ini</p>
          <p className="text-[11px] font-bold text-[#7A6E65]">{week.filter((w) => w.done).length} dari 7 hari {isKid ? "bercerita" : "tercatat"}</p>
        </div>
        <div className="grid grid-cols-7 gap-1.5">
          {week.map((w, i) => (
            <div key={w.d} className="flex flex-col items-center gap-1 min-w-0">
              <span className="text-[10px] font-display font-extrabold text-[#7A6E65]">{DAY_LETTER[i]}</span>
              <span className={cn("w-full max-w-[2.6rem] aspect-square rounded-2xl border-2 flex items-center justify-center", w.done ? "bg-[#FFFBEB] border-[#FDE08D]" : w.today ? "bg-[#EEF8FF] border-[#38B6FF] border-dashed" : "bg-[#F7F3EB] border-[#E6DFD2]", w.future && "opacity-50")}>
                {w.done ? <CozyIcon name="flame_streak" size={22} /> : <span className="text-[11px] font-display font-extrabold text-[#7A6E65] tabular-nums">{Number(w.d.slice(8))}</span>}
              </span>
            </div>
          ))}
        </div>
        {!isKid && (
          <div className="pt-1">
            <ChunkyProgressBar value={dailyUsed} max={Math.max(1, report.dssl)} variant={report.todayTotalSpend > report.dssl ? "peach" : "matcha"} label="Jatah aman hari ini terpakai" showFraction />
          </div>
        )}
      </section>

      {/* ───────── Lima ruang ───────── */}
      <motion.nav aria-label="Pilih ruang" variants={container} initial="hidden" animate="show" className="grid grid-cols-2 lg:grid-cols-6 gap-3 sm:gap-4">
        {SECTION_ORDER.map((id, idx) => {
          const sec = SECTIONS[id];
          const wide = idx === 0;
          const base = "group relative overflow-hidden rounded-[1.75rem] border-2 border-b-[6px] p-4 sm:p-5 flex flex-col gap-3 min-w-0 transition-transform hover:-translate-y-1 active:translate-y-[3px] active:border-b-[3px] block";
          const span = wide ? "col-span-2 lg:col-span-4" : id === "chat" ? "lg:col-span-2" : "lg:col-span-2";
          return (
            <motion.div key={id} variants={item} className={span}>
              <Link
                href={sec.href[who]}
                onClick={go}
                onPointerEnter={() => setHot(id)}
                onPointerLeave={() => setHot((h) => (h === id ? null : h))}
                onFocus={() => setHot(id)}
                onBlur={() => setHot((h) => (h === id ? null : h))}
                className={cn(base, sec.tone, "h-full")}
              >
                <CozyIcon name={sec.icon} size={wide ? 150 : 110} className="absolute -right-5 -bottom-6 opacity-[0.16] rotate-12 group-hover:rotate-6 group-hover:scale-110 transition-transform duration-300" />
                <div className="relative flex items-start justify-between gap-2">
                  <PortalCardArt id={id} kid={isKid} active={hot === id} className={cn("block shrink-0 -mt-1", wide ? "w-28 sm:w-36" : "w-[5.5rem] sm:w-28")} />
                  <CardBadge id={id} isKid={isKid} recordedToday={recordedToday} notif={notifCount} claimable={claimable} />
                </div>
                <div className="relative min-w-0 space-y-1.5">
                  <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#3D352E] leading-tight">{sec.title[who]}</h2>
                  {id === "kas" && (
                    <p className="text-xs sm:text-sm font-bold text-[#3D352E]/75 leading-relaxed">
                      {isKid ? sec.blurb.kid : recordedToday ? `Sisa jatah aman hari ini ${formatRupiah(report.remainingDailySafeSpend)}` : "Belum ada catatan hari ini. Yuk mulai!"}
                    </p>
                  )}
                  {id === "kas" && !isKid && (
                    <div className="grid grid-cols-2 gap-2 pt-1 max-w-sm">
                      <Mini label="Sisa minggu ini" value={formatRupiah(report.remainingWeeklyBudget)} />
                      <Mini label="Sisa bulan ini" value={formatRupiah(report.remainingMonthlyPool)} />
                    </div>
                  )}
                  {id === "chat" &&
                    (lastChat && lastAuthor ? (
                      <div className="flex items-start gap-2 pt-0.5 min-w-0">
                        <FamilyAvatar profile={lastAuthor} size={30} />
                        <p
                          className="min-w-0 rounded-2xl rounded-tl-sm px-2.5 py-1.5 text-xs font-bold text-[#3D352E] leading-snug line-clamp-2 break-words"
                          style={{ backgroundColor: identityColorFor(lastAuthor.id, allIds).bg, border: `2px solid ${identityColorFor(lastAuthor.id, allIds).border}` }}
                        >
                          <span className="font-extrabold" style={{ color: identityColorFor(lastAuthor.id, allIds).name }}>{shortName(lastAuthor.display_name)}: </span>
                          {lastChat.text || "mengirim foto"}
                        </p>
                      </div>
                    ) : (
                      <p className="text-xs font-bold text-[#3D352E]/75 leading-relaxed">Belum ada obrolan. Sapa keluargamu!</p>
                    ))}
                  {id === "postingan" && <p className="text-xs font-bold text-[#3D352E]/75 leading-relaxed">{notifCount > 0 ? `${notifCount} hal menunggu di notifikasi.` : "Kabar, peringkat, dan notifikasi keluarga."}</p>}
                  {id === "pet" && (
                    <div className="space-y-1.5">
                      <p className="text-xs font-bold text-[#3D352E]/75 leading-snug">{petName} • {stageMeta.name}</p>
                      {stage < 8 && <ChunkyProgressBar value={profile.stageXp} max={stageTarget.nextStageXpTarget} variant="taro" />}
                    </div>
                  )}
                  {id === "misi" && <p className="text-xs font-bold text-[#3D352E]/75 leading-relaxed">{claimable > 0 ? `${claimable} hadiah siap diklaim!` : "Selesaikan misi, kumpulkan poin dan medali."}</p>}
                </div>
                <span className="relative mt-auto self-start inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white/80 border border-[#3D352E]/10 text-[11px] font-display font-extrabold text-[#3D352E] group-hover:bg-white">
                  Buka <span aria-hidden="true" className="inline-block group-hover:translate-x-0.5 transition-transform">→</span>
                </span>
              </Link>
            </motion.div>
          );
        })}
      </motion.nav>
    </div>
  );
}

function Mini({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-white/80 border border-[#3D352E]/10 px-2.5 py-1.5 min-w-0">
      <p className="text-[10px] font-bold text-[#7A6E65] leading-snug">{label}</p>
      <p className="font-display text-sm font-extrabold tabular-nums text-[#3D352E] break-words">{value}</p>
    </div>
  );
}

function CardBadge({ id, isKid, recordedToday, notif, claimable }: { id: string; isKid: boolean; recordedToday: boolean; notif: number; claimable: number }) {
  let b: { text: string; cls: string } | null = null;
  if (id === "kas") b = recordedToday ? { text: isKid ? "Sudah menulis" : "Sudah dicatat", cls: "bg-[#58CC02] text-[#173300]" } : { text: isKid ? "Belum menulis" : "Belum dicatat", cls: "bg-[#FFC800] text-[#4A3500]" };
  if (id === "postingan" && notif > 0) b = { text: `${notif} baru`, cls: "bg-[#FF8B7B] text-[#3D352E]" };
  if (id === "misi" && claimable > 0) b = { text: `${claimable} siap klaim`, cls: "bg-[#58CC02] text-[#173300]" };
  if (!b) return null;
  return <span className={cn("px-2.5 py-1 rounded-full text-[11px] font-display font-extrabold shrink-0 shadow-sm", b.cls)}>{b.text}</span>;
}

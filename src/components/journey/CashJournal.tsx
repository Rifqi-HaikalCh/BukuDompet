"use client";

/**
 * Jurnal Kas (V5.9) — dipecah jadi dua menu agar tidak melelahkan:
 *
 *  ┌ Catat ──────────────────────────────────────────────────────────────┐
 *  │ 1. Ringkasan: pengeluaran hari ini / minggu ini / bulan ini terhadap batasnya (cincin berwarna). │
 *  │ 2. Catat Kas: formulir langsung di halaman (bukan modal).                                         │
 *  │ 3. Riwayat Kas (mengikuti tanggal yang dipilih di Catat Kas).                                     │
 *  └──────────────────────────────────────────────────────────────────────┘
 *  ┌ Buku Jurnal (V6.0) ─ tiap bagian tertutup, dibuka bila perlu, urut prioritas ──────────┐
 *  │ 1. Buku Kas: Ringkasan Kas + Riwayat Struk DIGABUNG (Hari: kalender & struk; Minggu: per hari; │
 *  │    Bulan: tren).                                                                              │
 *  │ 2. Pengeluaran per Kategori: bisa dibuka per kategori + batas wajar otomatis.                  │
 *  │ 3. Target & Kalkulasi: target yang kamu tentukan + angka otomatis (tanpa daftar kategori ganda).│
 *  │ 4. Detektif Saku.                                                                              │
 *  └──────────────────────────────────────────────────────────────────────┘
 * Tab terpilih ikut tersimpan di URL (`?tab=buku`) supaya tombol kembali browser tetap wajar.
 */
import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { CozyCard, formatRupiah } from "@/components/ui/CozyPrimitives";
import { CozyIcon } from "@/components/illustrations/CozyIcons";
import { AutoCalcCard, InspectorStatusCard, MicroLeakCard } from "@/components/journey/DetectiveInvestigation";
import { CashCalendar } from "@/components/journey/CashCalendar";
import { DaySummary, StreakStrip, TxFilter, type TxFilterId } from "@/components/journey/DayOverview";
import { MonthlyTrend } from "@/components/journey/MonthlyTrend";
import { KasMenuArt, type KasMenuId } from "@/components/journey/KasMenuArt";
import type { FinTx } from "@/lib/finance/types";
import { ReceiptCardItem, TransactionDayFeed, WeekByDay } from "@/components/journey/ReceiptViews";
import { CategorySpendList } from "@/components/journey/CategorySpendList";
import { fairCategoryLimits, fairStatus, topSpendCategories } from "@/lib/finance/insights";
import { CashEntryForm } from "@/components/user/TransactionDrawer";
import { MyTargetsCard } from "@/components/wallet/MyTargetsSheet";
import { LumiSection } from "@/components/ui/LumiSection";
import { PlayBuddy } from "@/components/schoolchild/GuideBuddy";
import { useBukuDompetStore } from "@/store/useBukuDompetStore";
import { useFinanceContext } from "@/lib/use-finance";
import { addDaysStr, localDateStr, mediumDateLabel } from "@/lib/dates";
import { soundEffects } from "@/lib/sound-effects";
import { cn, formatCompactRupiah } from "@/lib/utils";
import { useViewedUser } from "@/lib/use-viewed-user";
import { MoneyPositionCard } from "@/components/wallet/MoneyPositionCard";
import { TransactionActions } from "@/components/journey/TransactionEditor";
import { useRouter } from "next/navigation";
import { useUserCategories } from "@/lib/use-categories";
import { TutorialButton, TutorialTour, useTutorial, type TourStep } from "@/components/tutorial/TutorialTour";

type SummaryTab = "day" | "week" | "month";

const MENU: { id: KasMenuId; label: string; hint: string; tone: string }[] = [
  { id: "catat", label: "Catat", hint: "Ringkasan, catat kas, riwayat kas", tone: "bg-[#EFFBE6] border-[#9ED87A] border-b-[#58CC02]" },
  { id: "buku", label: "Buku Jurnal", hint: "Buku kas, kategori, target, detektif", tone: "bg-[#EEF8FF] border-[#9BD3FF] border-b-[#38B6FF]" },
];

/* ───────────── Cincin ringkasan ───────────── */

function toneOf(pct: number) {
  if (pct >= 100) return { ring: "#FF4B4B", soft: "#FFF2F0", text: "text-[#B0321F]", label: "Lewat batas" };
  if (pct >= 80) return { ring: "#FF9600", soft: "#FFF6E8", text: "text-[#9A4A00]", label: "Hampir habis" };
  if (pct >= 50) return { ring: "#FFC800", soft: "#FFFBEB", text: "text-[#8A6A00]", label: "Hati-hati" };
  return { ring: "#58CC02", soft: "#EFFBE6", text: "text-[#2E6F00]", label: "Aman" };
}

function SpendRing({ label, spent, limit, foot, delay = 0 }: { label: string; spent: number; limit: number; foot: string; delay?: number }) {
  const pct = limit > 0 ? Math.round((spent / limit) * 100) : 0;
  const t = toneOf(pct);
  const R = 34;
  const C = 2 * Math.PI * R;
  const fill = Math.min(1, limit > 0 ? spent / limit : 0);
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, type: "spring", stiffness: 260, damping: 22 }}
      className="rounded-3xl bg-white border-2 border-[#E6DFD2] border-b-[4px] border-b-[#D4C9B4] p-3 flex flex-col items-center text-center min-w-0"
    >
      <p className="text-[11px] font-display font-extrabold uppercase tracking-wide text-[#7A6E65]">{label}</p>
      <div className="relative w-[84px] h-[84px] my-1">
        <svg viewBox="0 0 84 84" className="w-full h-full -rotate-90" aria-hidden="true">
          <circle cx={42} cy={42} r={R} fill={t.soft} stroke="#EFE9DC" strokeWidth={9} />
          <motion.circle
            cx={42}
            cy={42}
            r={R}
            fill="none"
            stroke={t.ring}
            strokeWidth={9}
            strokeLinecap="round"
            strokeDasharray={C}
            initial={{ strokeDashoffset: C }}
            animate={{ strokeDashoffset: C * (1 - fill) }}
            transition={{ delay: delay + 0.15, duration: 0.9, ease: "easeOut" }}
          />
        </svg>
        <div className="absolute inset-0 grid place-items-center">
          <span className={cn("font-display text-lg font-extrabold tabular-nums leading-none", t.text)}>{pct}%</span>
        </div>
      </div>
      <p className="font-display text-base font-extrabold tabular-nums text-[#3D352E] leading-tight break-all">{formatRupiah(spent)}</p>
      <p className="text-[10px] font-bold text-[#7A6E65] leading-snug">dari {formatCompactRupiah(limit)}</p>
      <span className={cn("mt-1.5 px-2 py-0.5 rounded-lg text-[10px] font-display font-extrabold", t.text)} style={{ background: t.soft }}>
        {t.label}
      </span>
      <p className="mt-1 text-[10px] font-bold text-[#7A6E65] leading-snug">{foot}</p>
    </motion.div>
  );
}

/* ───────────── Halaman ───────────── */

export function CashJournal() {
  const { profile, petName, userTransactions, report, owlMood } = useViewedUser();
  const fin = useFinanceContext(profile.id);
  const setTransactionDrawerOpen = useBukuDompetStore((s) => s.setTransactionDrawerOpen);
  const streakFreezeDates = useBukuDompetStore((s) => s.streakFreezeDates);
  const zeroSpendDates = useBukuDompetStore((s) => s.zeroSpendDates);
  const today = localDateStr();

  const router = useRouter();
  const currentRole = useBukuDompetStore((s) => s.currentRole);
  const cats = useUserCategories(profile.id);
  // Mode tutorial: muncul selama pengguna kas belum punya dompet (wadah uang adalah langkah pertama).
  const noWallets = currentRole === "user" && cats.linkable.length === 0;
  const tour = useTutorial(`kas-${profile.id}`, noWallets);
  const [menu, setMenu] = useState<KasMenuId>("catat");
  const toCatat = () => setMenu("catat");
  const toBuku = () => setMenu("buku");
  const tourSteps: TourStep[] = [
    { title: "Halo, aku Kak Lumi!", text: "Aku temani kamu mengenal Jurnal Kas dari awal sampai akhir. Tekan Jeda kalau mau membaca pelan-pelan, atau matikan suaraku dengan tombol speaker.", mood: "yay" },
    { target: '[data-tour="kas-menu"]', before: toCatat, title: "Dua menu saja", text: "Menu Catat untuk menulis uang keluar, masuk, dan tabungan hari ini. Menu Buku Jurnal untuk membaca riwayat dan hasil hitungan.", mood: "wow" },
    { target: '[data-tour="kas-summary"]', before: toCatat, title: "Ringkasan pengeluaran", text: "Tiga lingkaran ini membandingkan belanja hari ini, minggu ini, dan bulan ini dengan batas amanmu. Hijau aman, kuning hati-hati, merah lewat batas.", mood: "think" },
    { target: '[data-tour="cash-form"]', before: toCatat, title: "Catat kas di sini", text: "Pilih Keluar, Masuk, atau Nabung. Tulis nominal atau rincian barang, lalu pilih kategori. Kategori menentukan dompet mana yang dipakai.", mood: "idle" },
    { target: '[data-tour="cash-form"]', before: toCatat, title: "Aku ikut mengecek", text: "Kalau nominalnya janggal, misalnya dua rupiah atau lebih besar dari uang bulananmu, aku akan menyorot kolomnya dan bertanya dulu sebelum disimpan.", mood: "ask" },
    { target: '[data-tour="kas-today"]', before: toCatat, title: "Riwayat Kas", text: "Catatan di tanggal yang kamu pilih saat mencatat muncul di sini. Bisa diubah atau dihapus kalau salah tulis.", mood: "wow" },
    { target: "#buku-kas", before: toBuku, title: "Buku Kas", text: "Ringkasan dan riwayat struk ada di satu buku. Tab Hari untuk kalender, Minggu untuk catatan per hari, Bulan untuk tren.", mood: "think" },
    { target: "#buku-kategori", before: toBuku, title: "Pengeluaran per kategori", text: "Ketuk kategori untuk melihat barang apa saja yang dibeli. Garis putus-putus adalah batas wajar yang kuhitung dari uang bulananmu.", mood: "wow" },
    { target: "#buku-target", before: toBuku, title: "Target dan kalkulasi", text: "Atur target uang bulanan dan tabunganmu sendiri. Angka sisa mingguan dan bulanan dihitung otomatis.", mood: "idle" },
    { target: "#buku-detektif", before: toBuku, title: "Detektif Saku", text: "Aku mencari jajan kecil yang berulang dan bisa menguras dompet tanpa terasa.", mood: "think" },
    {
      before: toCatat,
      title: noWallets ? "Langkah pertama: buat dompet" : "Siap mencatat!",
      text: noWallets
        ? "Sebelum mencatat, tentukan dulu wadah uangmu: dompet makan, transportasi, kuliah, dan lainnya. Dengan begitu setiap rupiah punya tempat."
        : "Dompet, celengan, dan kebutuhan darurat ada di halaman Dompet dan Celengan. Yuk mulai catat pengeluaran pertamamu hari ini!",
      mood: noWallets ? "ask" : "yay",
      action: noWallets
        ? {
            label: "Buat Dompet Sekarang",
            onClick: () => {
              tour.finish();
              router.push("/app/kas/dompet");
            },
          }
        : undefined,
    },
  ];

  const [hot, setHot] = useState<KasMenuId | null>(null);
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("tab");
    if (q === "buku") setMenu("buku");
  }, []);
  const pickMenu = (id: KasMenuId) => {
    soundEffects.tactileClick();
    setMenu(id);
    window.history.replaceState(null, "", id === "catat" ? "/app/kas" : "/app/kas?tab=buku");
  };

  /* Ringkasan: hari ini, minggu ini, bulan (siklus) ini */
  const monthLimit = fin?.budget.monthlyBudget || profile.monthly_budget_target || report.monthlyAllowance;
  const monthSpent = fin ? fin.totals.ownSpent : report.totalSpentThisMonth;
  const daysLeft = fin?.cycle.daysLeft ?? report.remainingDaysInMonth;
  const monthPct = monthLimit > 0 ? Math.round((monthSpent / monthLimit) * 100) : 0;
  const lumiLine =
    monthPct >= 100
      ? "Batas bulan ini sudah terlewati. Yuk rem jajan dan cek Detektif Saku di Buku Jurnal."
      : monthPct >= 80
      ? `Tinggal ${formatRupiah(Math.max(0, monthLimit - monthSpent))} untuk ${daysLeft} hari lagi. Pelan-pelan ya!`
      : report.todayTotalSpend > report.dssl && report.dssl > 0
      ? "Hari ini sudah melewati batas aman harian. Besok kita hemat lagi ya."
      : "Keuanganmu masih aman. Catat setiap pengeluaran supaya angka ini tetap jujur!";

  /* Riwayat Kas mengikuti tanggal yang dipilih di formulir Catat Kas */
  const [catatDate, setCatatDate] = useState(today);
  const todayTx = useMemo(() => userTransactions.filter((t) => t.transaction_date === catatDate), [userTransactions, catatDate]);
  const catatIsToday = catatDate === today;
  const todayTotals = useMemo(() => {
    const sum = (type: string) => todayTx.filter((t) => t.type === type).reduce((s, t) => s + Number(t.total_amount), 0);
    return { income: sum("income"), expense: sum("expense"), saving: sum("saving") };
  }, [todayTx]);
  const formRef = useRef<HTMLDivElement>(null);
  const goToForm = () => {
    soundEffects.tactileClick();
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  /* Buku Jurnal: buku kas (ringkasan + riwayat struk), kategori, target */
  const [tab, setTab] = useState<SummaryTab>("day");
  const cycleStart = fin?.cycle.start ?? `${today.slice(0, 7)}-01`;
  const cycleEnd = fin?.cycle.end ?? today;
  const catSummary = useMemo(() => {
    const d = topSpendCategories(userTransactions as unknown as FinTx[], { userId: profile.id, start: cycleStart, end: cycleEnd, limit: 50 });
    const pool = fin ? Math.max(0, fin.budget.monthlyBudget - fin.budget.mandatorySavingsTarget) : 0;
    const fair = fairCategoryLimits({ categories: d.items.map((c) => ({ name: c.category, need: c.need })).concat(cats.expense.filter((c) => !d.items.some((x) => x.category === c.name)).map((c) => ({ name: c.name, need: c.group === "need" }))), pool, wallets: fin?.wallets ?? [] });
    return { count: d.items.length, over: d.items.filter((c) => fairStatus(c.total, fair[c.category]) === "over").length, top: d.items[0] };
  }, [userTransactions, profile.id, cycleStart, cycleEnd, fin, cats.expense]);
  const [dayStr, setDayStr] = useState<string>(() => localDateStr());
  const [txFilter, setTxFilter] = useState<TxFilterId>("all");
  const dayTransactions = useMemo(() => userTransactions.filter((t) => t.transaction_date === dayStr), [userTransactions, dayStr]);
  const dayTotals = useMemo(() => {
    const sum = (type: string) => dayTransactions.filter((t) => t.type === type).reduce((s, t) => s + Number(t.total_amount), 0);
    return { income: sum("income"), expense: sum("expense"), saving: sum("saving") };
  }, [dayTransactions]);
  const filteredDay = useMemo(() => (txFilter === "all" ? dayTransactions : dayTransactions.filter((t) => t.type === txFilter)), [dayTransactions, txFilter]);
  const weeklyTransactions = useMemo(() => {
    const cutoff = addDaysStr(today, -6);
    return userTransactions.filter((t) => t.transaction_date >= cutoff && t.transaction_date <= today);
  }, [userTransactions, today]);

  return (
    <MotionConfig reducedMotion="user">
      <div className="space-y-5 min-w-0">
        <div className="flex items-end justify-between gap-3 flex-wrap">
          <div className="min-w-0">
            <h1 className="font-display text-xl sm:text-2xl font-extrabold text-[#3D352E] leading-snug">Jurnal Kas</h1>
            <p className="text-xs font-bold text-[#7A6E65] leading-snug">Catat dulu, baca nanti. Semua detail ada di Buku Jurnal.</p>
          </div>
          <TutorialButton
            onClick={() => {
              setMenu("catat");
              tour.replay();
            }}
          />
        </div>
        <TutorialTour open={tour.open} steps={tourSteps} title="Tutorial Jurnal Kas" onExit={tour.exit} onFinish={tour.finish} />

        {/* Menu bergambar (sepadan dengan menu Cerita anak) */}
        <div role="tablist" aria-label="Menu Jurnal Kas" className="grid grid-cols-2 gap-2.5" data-tour="kas-menu">
          {MENU.map((m) => {
            const on = menu === m.id;
            return (
              <button
                key={m.id}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => pickMenu(m.id)}
                onPointerEnter={() => setHot(m.id)}
                onPointerLeave={() => setHot((h) => (h === m.id ? null : h))}
                onFocus={() => setHot(m.id)}
                onBlur={() => setHot((h) => (h === m.id ? null : h))}
                className={cn(
                  "relative flex items-center gap-2 sm:gap-3 text-left rounded-3xl border-2 border-b-[6px] px-2.5 sm:px-4 py-2.5 cursor-pointer transition-transform min-w-0",
                  "focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-[#38B6FF] active:border-b-[2px] active:translate-y-[4px]",
                  on ? cn(m.tone, "-translate-y-1") : "bg-white border-[#E6DFD2] border-b-[#D4C9B4] hover:bg-[#FFFDF9]"
                )}
              >
                {on && <span className="absolute -top-2.5 left-4 px-2 py-0.5 rounded-full bg-[#3D352E] text-white font-display text-[9px] font-extrabold uppercase tracking-wider">Sedang dibuka</span>}
                <KasMenuArt id={m.id} active={on || hot === m.id} className="w-14 h-14 sm:w-20 sm:h-20 shrink-0" />
                <span className="min-w-0">
                  <span className="block font-display text-base sm:text-lg font-extrabold text-[#3D352E] leading-tight">{m.label}</span>
                  <span className="block text-[11px] font-bold text-[#5E544B] leading-snug">{m.hint}</span>
                </span>
              </button>
            );
          })}
        </div>

        <AnimatePresence mode="wait" initial={false}>
          {menu === "catat" ? (
            <motion.div key="catat" initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 16 }} transition={{ duration: 0.2 }} className="space-y-5 min-w-0">
              {/* 1. Ringkasan */}
              <section aria-label="Ringkasan pengeluaran" className="space-y-3 min-w-0" data-tour="kas-summary">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-lg font-extrabold text-[#3D352E]">Ringkasan</h2>
                  <span className="text-[11px] font-bold text-[#7A6E65]">% menuju batas</span>
                </div>
                <div className="grid grid-cols-3 gap-2 sm:gap-3">
                  <SpendRing label="Hari ini" spent={report.todayTotalSpend} limit={report.dssl} foot="batas aman harian" />
                  <SpendRing label="Minggu ini" spent={report.totalSpentThisWeek} limit={report.weeklyBudgetAllowance} foot="7 hari terakhir" delay={0.08} />
                  <SpendRing label="Bulan ini" spent={monthSpent} limit={monthLimit} foot={`${daysLeft} hari lagi`} delay={0.16} />
                </div>
                <PlayBuddy size="sm" text={lumiLine} cheer={monthPct >= 100 ? "oops" : monthPct >= 80 ? "think" : "idle"} />
                <MoneyPositionCard userId={profile.id} readOnly={currentRole === "supervisor"} name={profile.display_name} />
              </section>

              {/* 2. Catat Kas (langsung di halaman) */}
              <section ref={formRef} aria-label="Catat kas" className="space-y-3 min-w-0 scroll-mt-24">
                <div className="flex items-center gap-2">
                  <CozyIcon name="plus_record" size={26} />
                  <h2 className="font-display text-lg font-extrabold text-[#3D352E]">Catat Kas</h2>
                </div>
                <CashEntryForm variant="inline" onDone={() => setTransactionDrawerOpen(false)} onDateChange={setCatatDate} />
              </section>

              {/* 3. Riwayat kas (tanggal yang dipilih di Catat Kas) */}
              <section aria-label="Riwayat kas" className="space-y-3 min-w-0" data-tour="kas-today">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <CozyIcon name="missions_scroll" size={26} />
                    <h2 className="font-display text-lg font-extrabold text-[#3D352E]">Riwayat Kas</h2>
                    <span className="text-[11px] font-bold text-[#7A6E65]">{catatIsToday ? "hari ini" : mediumDateLabel(catatDate)}</span>
                  </div>
                  <span className="text-[11px] font-display font-extrabold tabular-nums text-[#7A6E65]">
                    <span className="text-[#C83E2B]">-{formatCompactRupiah(todayTotals.expense)}</span>
                    {todayTotals.income > 0 && <span className="text-[#2E6F00]"> • +{formatCompactRupiah(todayTotals.income)}</span>}
                  </span>
                </div>
                {todayTx.length === 0 ? (
                  <CozyCard tone="white" className="text-center space-y-2 py-6">
                    <p className="font-display text-base font-extrabold text-[#3D352E]">{catatIsToday ? "Belum ada catatan hari ini" : "Belum ada catatan di tanggal ini"}</p>
                    <button type="button" onClick={goToForm} className="text-xs font-display font-extrabold text-[#1E88E5] underline cursor-pointer">
                      Mulai catat di atas
                    </button>
                  </CozyCard>
                ) : (
                  <div className="space-y-2.5 min-w-0">
                    {todayTx.map((tx) => (
                      <ReceiptCardItem key={tx.id} tx={tx} />
                    ))}
                  </div>
                )}
              </section>
            </motion.div>
          ) : (
            <motion.div key="buku" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.2 }} className="space-y-3 min-w-0">
              {/* 1. Buku Kas = Ringkasan Kas + Riwayat Struk (satu tempat, tanpa angka ganda) */}
              <LumiSection
                id="buku-kas"
                storeKey="kas-bukukas"
                art="receipt"
                tone="sky"
                title="Buku Kas"
                subtitle="Riwayat struk dan ringkasan per hari, minggu, bulan."
                summary={`Minggu ini -${formatCompactRupiah(report.totalSpentThisWeek)} • ${userTransactions.length} catatan`}
              >
                <div role="tablist" aria-label="Periode buku kas" className="grid grid-cols-3 gap-2 bg-[#F7F3EB] p-1.5 rounded-2xl border-2 border-[#E6DFD2]">
                  {(
                    [
                      { id: "day", label: "Hari" },
                      { id: "week", label: "Minggu" },
                      { id: "month", label: "Bulan" },
                    ] as const
                  ).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      role="tab"
                      aria-selected={tab === t.id}
                      onClick={() => {
                        soundEffects.tactileClick();
                        setTab(t.id);
                      }}
                      className={cn(
                        "py-2 px-2 rounded-xl font-display text-sm font-extrabold transition-all cursor-pointer",
                        tab === t.id ? "bg-[#38B6FF] text-white border-b-[3px] border-b-[#1E88E5]" : "bg-white text-[#3D352E] border border-[#E6DFD2] hover:bg-[#FFFDF9]"
                      )}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.18 }} className="space-y-3 min-w-0">
                    {tab === "day" && (
                      <>
                        <StreakStrip profile={profile} />
                        <CashCalendar
                          transactions={userTransactions}
                          selected={dayStr}
                          onSelect={(d) => {
                            setDayStr(d);
                            setTxFilter("all");
                          }}
                          today={today}
                          freezeDates={streakFreezeDates}
                          zeroDates={zeroSpendDates}
                          dssl={report.dssl}
                        />
                        <DaySummary income={dayTotals.income} expense={dayTotals.expense} saving={dayTotals.saving} dssl={report.dssl} isToday={dayStr === today} zeroSpend={zeroSpendDates.includes(dayStr)} frozen={streakFreezeDates.includes(dayStr)} />
                        <TxFilter value={txFilter} onChange={setTxFilter} />
                        <TransactionDayFeed dateStr={dayStr} transactions={filteredDay} onAddClick={() => setTransactionDrawerOpen(true, dayStr)} />
                      </>
                    )}
                    {tab === "week" && <WeekByDay transactions={weeklyTransactions} today={today} dssl={report.dssl} />}
                    {tab === "month" && (
                      <MonthlyTrend
                        transactions={userTransactions as unknown as FinTx[]}
                        userId={profile.id}
                        today={today}
                        monthlyBudget={profile.monthly_budget_target}
                        savingTarget={profile.monthly_saving_target}
                        dssl={report.dssl}
                        renderActions={currentRole === "supervisor" ? undefined : (tx) => <TransactionActions tx={tx} />}
                      />
                    )}
                  </motion.div>
                </AnimatePresence>
              </LumiSection>

              {/* 2. Pengeluaran per kategori + batas wajar */}
              <LumiSection
                id="buku-kategori"
                storeKey="kas-kategori"
                art="chart"
                tone="matcha"
                title="Pengeluaran per Kategori"
                subtitle="Ketuk kategori untuk melihat barangnya. Ada batas wajar otomatis."
                summary={catSummary.count === 0 ? "Belum ada pengeluaran" : catSummary.over > 0 ? `${catSummary.over} kategori lewat batas wajar` : `Terbesar: ${catSummary.top?.category} (${catSummary.top?.share}%)`}
                summaryTone={catSummary.over > 0 ? "bad" : "good"}
                openMood="think"
              >
                <CategorySpendList userId={profile.id} start={cycleStart} end={cycleEnd} />
              </LumiSection>

              {/* 3. Target & kalkulasi otomatis */}
              <LumiSection
                id="buku-target"
                storeKey="kas-target"
                art="target"
                tone="honey"
                title="Target & Kalkulasi"
                subtitle="Target yang kamu tentukan dan sisa uang yang dihitung otomatis."
                summary={`Batas ${formatCompactRupiah(monthLimit)} • terpakai ${monthPct}%`}
                summaryTone={monthPct >= 100 ? "bad" : monthPct >= 80 ? "warn" : "good"}
              >
                <MyTargetsCard userId={profile.id} />
                <AutoCalcCard report={report} compact />
              </LumiSection>

              {/* 4. Detektif Saku */}
              <LumiSection
                id="buku-detektif"
                storeKey="kas-detektif"
                art="detective"
                tone="taro"
                title="Detektif Saku"
                subtitle="Status dompet hari ini dan radar jajan kecil yang berulang."
                summary={report.statusTitle}
                summaryTone={report.statusColor === "matcha" ? "good" : report.statusColor === "berry" ? "bad" : "warn"}
                openMood="think"
              >
                <InspectorStatusCard report={report} owlMood={owlMood} />
                <MicroLeakCard report={report} petName={petName} />
              </LumiSection>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}

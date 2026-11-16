"use client";

/**
 * Jurnal Kas (V5.7) — satu halaman untuk membaca dan mengelola catatan uang:
 *   1. Target Bulananku (ubah sendiri)      2. Kalkulasi Otomatis Mingguan & Bulanan
 *   3. Ringkasan Kas (tab Hari | Minggu | Bulan)  4. Cocokkan Saldo Nyata
 *   5. Kalender & Rekap Kas                 6. Detektif Kas (rincian Inspektur Saku, dilipat)
 * Urutan mengikuti kebiasaan pakai: lihat sisa uang → lihat catatan → rapikan → telusuri.
 */
import React, { useMemo, useState } from "react";
import { CozyCard, TactileButton } from "@/components/ui/CozyPrimitives";
import { CozyIcon } from "@/components/illustrations/CozyIcons";
import { GlyphInline } from "@/components/illustrations/GlyphIcons";
import { AutoCalcCard, InspectorStatusCard, MicroLeakCard } from "@/components/journey/DetectiveInvestigation";
import { CashCalendar } from "@/components/journey/CashCalendar";
import { DaySummary, StreakStrip, TxFilter, type TxFilterId } from "@/components/journey/DayOverview";
import { MonthlyTrend } from "@/components/journey/MonthlyTrend";
import type { FinTx } from "@/lib/finance/types";
import { MonthlySummary, TransactionDayFeed, WeeklySummary } from "@/components/journey/ReceiptViews";
import { CashReconcileCard } from "@/components/user/FinanceHabitCards";
import { MyTargetsCard } from "@/components/wallet/MyTargetsSheet";
import { useBukuDompetStore } from "@/store/useBukuDompetStore";
import { addDaysStr, localDateStr } from "@/lib/dates";
import { soundEffects } from "@/lib/sound-effects";
import { cn } from "@/lib/utils";
import { useViewedUser } from "@/lib/use-viewed-user";

type SummaryTab = "day" | "week" | "month";

const TABS: { id: SummaryTab; label: string }[] = [
  { id: "day", label: "Hari" },
  { id: "week", label: "Minggu" },
  { id: "month", label: "Bulan" },
];

export function CashJournal() {
  const { profile, petName, userTransactions, report, owlMood } = useViewedUser();
  const setTransactionDrawerOpen = useBukuDompetStore((s) => s.setTransactionDrawerOpen);
  const [tab, setTab] = useState<SummaryTab>("day");
  const [dayStr, setDayStr] = useState<string>(() => localDateStr());
  const [detectiveOpen, setDetectiveOpen] = useState(false);
  const [txFilter, setTxFilter] = useState<TxFilterId>("all");
  const streakFreezeDates = useBukuDompetStore((s) => s.streakFreezeDates);
  const zeroSpendDates = useBukuDompetStore((s) => s.zeroSpendDates);
  const today = localDateStr();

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
    <div className="space-y-5 min-w-0">
      <CozyCard tone="matcha" className="p-4 sm:p-5 flex items-center justify-between gap-3 flex-wrap">
        <div className="min-w-0">
          <h1 className="font-display text-xl sm:text-2xl font-extrabold text-[#3D352E] leading-snug">Jurnal Kas</h1>
          <p className="text-xs font-bold text-[#3D352E]/80 leading-snug">Catat uang masuk dan keluar. Lupa mencatat kemarin? Pilih tanggalnya saat mencatat.</p>
        </div>
        <TactileButton
          variant="matcha"
          size="lg"
          onClick={() => {
            soundEffects.tactileClick();
            setTransactionDrawerOpen(true);
          }}
        >
          <CozyIcon name="plus_record" size={22} /> Catat Kas
        </TactileButton>
      </CozyCard>

      <MyTargetsCard userId={profile.id} />

      <AutoCalcCard report={report} />

      {/* Ringkasan Kas */}
      <section aria-label="Ringkasan kas" className="space-y-3 min-w-0">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h2 className="font-display text-lg font-extrabold text-[#3D352E]">Ringkasan Kas</h2>
        </div>
        <div role="tablist" aria-label="Periode ringkasan" className="grid grid-cols-3 gap-2 bg-[#F7F3EB] p-1.5 rounded-2xl border-2 border-[#E6DFD2]">
          {TABS.map((t) => (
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
                "py-2.5 px-2 rounded-xl font-display text-sm font-extrabold transition-all cursor-pointer",
                tab === t.id ? "bg-[#7ED957] text-[#173300] border-b-[3px] border-b-[#46A302]" : "bg-white text-[#3D352E] border border-[#E6DFD2] hover:bg-[#FFFDF9]"
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === "day" && (
          <div className="space-y-3 min-w-0">
            <StreakStrip profile={profile} />
            <CashCalendar transactions={userTransactions} selected={dayStr} onSelect={(d) => { setDayStr(d); setTxFilter("all"); }} today={today} freezeDates={streakFreezeDates} zeroDates={zeroSpendDates} dssl={report.dssl} />
            <DaySummary income={dayTotals.income} expense={dayTotals.expense} saving={dayTotals.saving} dssl={report.dssl} isToday={dayStr === today} zeroSpend={zeroSpendDates.includes(dayStr)} frozen={streakFreezeDates.includes(dayStr)} />
            <TxFilter value={txFilter} onChange={setTxFilter} />
            <TransactionDayFeed dateStr={dayStr} transactions={filteredDay} onAddClick={() => setTransactionDrawerOpen(true, dayStr)} />
          </div>
        )}
        {tab === "week" && <WeeklySummary report={report} weeklyTransactions={weeklyTransactions} />}
        {tab === "month" && (
          <div className="space-y-4 min-w-0">
            <MonthlyTrend transactions={userTransactions as unknown as FinTx[]} userId={profile.id} today={today} monthlyBudget={profile.monthly_budget_target} savingTarget={profile.monthly_saving_target} />
            <MonthlySummary report={report} />
          </div>
        )}
      </section>

      <CashReconcileCard userId={profile.id} />

      {/* Detektif Kas (dilipat agar halaman tidak padat) */}
      <section className="space-y-3 min-w-0">
        <button
          type="button"
          aria-expanded={detectiveOpen}
          onClick={() => {
            soundEffects.tactileClick();
            setDetectiveOpen((v) => !v);
          }}
          className="w-full flex items-center justify-between gap-3 rounded-3xl bg-white border-2 border-[#E6DFD2] border-b-[4px] border-b-[#D4C9B4] p-4 text-left cursor-pointer"
        >
          <span className="flex items-center gap-3 min-w-0">
            <CozyIcon name="detective_radar" size={30} className="shrink-0" />
            <span className="min-w-0">
              <span className="block font-display text-base font-extrabold text-[#3D352E] leading-snug">Detektif Kas • Inspektur Saku</span>
              <span className="block text-xs font-bold text-[#7A6E65] leading-snug">Status dompet hari ini dan radar jajan kecil yang berulang.</span>
            </span>
          </span>
          <GlyphInline name={detectiveOpen ? "chevron_up" : "chevron_down"} className="w-5 h-5 shrink-0" />
        </button>
        {detectiveOpen && (
          <div className="space-y-5">
            <InspectorStatusCard report={report} owlMood={owlMood} />
            <MicroLeakCard report={report} petName={petName} />
          </div>
        )}
      </section>
    </div>
  );
}

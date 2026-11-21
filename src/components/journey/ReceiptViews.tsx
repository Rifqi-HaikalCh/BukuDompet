"use client";

/**
 * Tampilan struk & ringkasan kas yang dipakai halaman /app/journey.
 * Tabungan (type "saving") ditampilkan biru dengan ikon celengan, BUKAN merah seperti pengeluaran.
 */
import { GlyphInline } from "@/components/illustrations/GlyphIcons";
import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown, ChevronUp, Sparkles } from "@/components/illustrations/UiGlyphs";
import { useBukuDompetStore } from "@/store/useBukuDompetStore";
import type { SpendingDetectiveReport } from "@/lib/spending-detective";
import { CozyIcon, CategoryIcon } from "@/components/illustrations/CozyIcons";
import { TactileButton, CozyCard, ChunkyProgressBar, formatRupiah } from "@/components/ui/CozyPrimitives";
import { addDaysStr, parseLocalDate } from "@/lib/dates";
import { soundEffects } from "@/lib/sound-effects";
import { TransactionActions } from "@/components/journey/TransactionEditor";
import { cn } from "@/lib/utils";

type TxList = ReturnType<typeof useBukuDompetStore.getState>["transactions"];

export function WeeklySummary({
  report,
  weeklyTransactions,
}: {
  report: SpendingDetectiveReport;
  weeklyTransactions: TxList;
}) {
  const [showAllWeeklyTx, setShowAllWeeklyTx] = useState<boolean>(false);
  const visibleWeeklyTx = showAllWeeklyTx ? weeklyTransactions : weeklyTransactions.slice(0, 5);
  return (
    <CozyCard tone="white" className="space-y-4">
      <div className="flex items-center justify-between gap-2 min-w-0">
        <div className="min-w-0">
          <h2 className="font-display text-xl font-extrabold text-[#3D352E] leading-snug break-words">
            Ringkasan Kas Mingguan (7 Hari)
          </h2>
          <p className="text-xs font-bold text-[#7A6E65]">
            Otomatis menghitung pengeluaran & sisa jatah mingguanmu
          </p>
        </div>
        <CozyIcon name="calendar_streak" size={30} />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-3.5 rounded-2xl bg-[#F7F3EB] border-2 border-[#E6DFD2] border-b-[4px] border-b-[#D4C9B4] min-w-0">
          <p className="text-xs font-bold text-[#7A6E65] leading-snug break-words">
            Jatah Mingguan Aman
          </p>
          <p className="font-display font-extrabold tabular-nums text-base sm:text-lg text-[#3D352E] break-words mt-0.5">
            {formatRupiah(report.weeklyBudgetAllowance)}
          </p>
        </div>
        <div className="p-3.5 rounded-2xl bg-[#F7F3EB] border-2 border-[#E6DFD2] border-b-[4px] border-b-[#D4C9B4] min-w-0">
          <p className="text-xs font-bold text-[#7A6E65] leading-snug break-words">
            Terpakai Minggu Ini
          </p>
          <p className="font-display font-extrabold tabular-nums text-base sm:text-lg text-[#C83E2B] break-words mt-0.5">
            -{formatRupiah(report.totalSpentThisWeek)}
          </p>
        </div>
        <div className="p-3.5 rounded-2xl bg-[#F7F3EB] border-2 border-[#E6DFD2] border-b-[4px] border-b-[#D4C9B4] min-w-0">
          <p className="text-xs font-bold text-[#7A6E65] leading-snug break-words">
            Sisa Uang Minggu Ini
          </p>
          <p className="font-display font-extrabold tabular-nums text-base sm:text-lg text-[#2E6F00] break-words mt-0.5">
            {formatRupiah(report.remainingWeeklyBudget)}
          </p>
        </div>
      </div>

      <ChunkyProgressBar
        value={report.remainingWeeklyBudget}
        max={report.weeklyBudgetAllowance}
        variant="sky"
        label="Sisa Kuota Mingguan"
        showFraction
      />

      <div className="space-y-2.5 pt-2 min-w-0">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h3 className="font-display text-base font-extrabold text-[#3D352E]">
            Daftar Transaksi 7 Hari Terakhir
          </h3>
          <span className="text-xs font-display font-extrabold text-[#7A6E65]">
            {weeklyTransactions.length} Transaksi
          </span>
        </div>
        {visibleWeeklyTx.map((tx) => (
          <ReceiptCardItem key={tx.id} tx={tx} />
        ))}
        {weeklyTransactions.length > 5 && (
          <TactileButton
            variant="cream"
            size="sm"
            fullWidth
            onClick={() => setShowAllWeeklyTx((prev) => !prev)}
          >
            {showAllWeeklyTx
              ? <>Sembunyikan Sebagian <ChevronUp className="w-4 h-4" aria-hidden="true" /></>
              : <>Lihat Semua ({weeklyTransactions.length} Transaksi) <ChevronDown className="w-4 h-4" aria-hidden="true" /></>}
          </TactileButton>
        )}
      </div>
    </CozyCard>
  );
}

export function MonthlySummary({ report }: { report: SpendingDetectiveReport }) {
  return (
    <CozyCard tone="white" className="space-y-4">
      <div className="flex items-center justify-between gap-2 min-w-0">
        <div className="min-w-0">
          <h2 className="font-display text-xl font-extrabold text-[#3D352E] leading-snug break-words">
            Ringkasan Kas Bulanan & Target Tabungan
          </h2>
          <p className="text-xs font-bold text-[#7A6E65]">
            Sisa {report.remainingDaysInMonth} hari lagi di bulan ini
          </p>
        </div>
        <CozyIcon name="cat_saving" size={30} />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="p-3.5 rounded-2xl bg-[#F7F3EB] border-2 border-[#E6DFD2] border-b-[4px] border-b-[#D4C9B4] min-w-0">
          <p className="text-xs font-bold text-[#7A6E65] leading-snug break-words">
            Total Uang Saku Bulanan
          </p>
          <p className="font-display font-extrabold tabular-nums text-base sm:text-lg text-[#2E6F00] break-words mt-0.5">
            +{formatRupiah(report.monthlyAllowance)}
          </p>
        </div>
        <div className="p-3.5 rounded-2xl bg-[#F7F3EB] border-2 border-[#E6DFD2] border-b-[4px] border-b-[#D4C9B4] min-w-0">
          <p className="text-xs font-bold text-[#7A6E65] leading-snug break-words">
            Target Tabungan Dikunci
          </p>
          <p className="font-display font-extrabold tabular-nums text-base sm:text-lg text-[#4A3500] break-words mt-0.5">
            {formatRupiah(report.monthlySavingTarget)}
          </p>
        </div>
        <div className="p-3.5 rounded-2xl bg-[#F7F3EB] border-2 border-[#E6DFD2] border-b-[4px] border-b-[#D4C9B4] min-w-0">
          <p className="text-xs font-bold text-[#7A6E65] leading-snug break-words">
            Total Terpakai Bulan Ini
          </p>
          <p className="font-display font-extrabold tabular-nums text-base sm:text-lg text-[#C83E2B] break-words mt-0.5">
            -{formatRupiah(report.totalSpentThisMonth)}
          </p>
        </div>
        <div className="p-3.5 rounded-2xl bg-[#F7F3EB] border-2 border-[#E6DFD2] border-b-[4px] border-b-[#D4C9B4] min-w-0">
          <p className="text-xs font-bold text-[#7A6E65] leading-snug break-words">
            Sisa Uang Bulan Ini
          </p>
          <p className="font-display font-extrabold tabular-nums text-base sm:text-lg text-[#2E6F00] break-words mt-0.5">
            {formatRupiah(report.remainingTotalBalanceThisMonth)}
          </p>
        </div>
      </div>

      <ChunkyProgressBar
        value={report.remainingMonthlyPool}
        max={report.monthlySpendablePool}
        variant="matcha"
        label="Sisa Jatah Belanja Bulanan (Di Luar Tabungan)"
        showFraction
      />

      <div className="space-y-2 pt-2 min-w-0">
        <h3 className="font-display text-base font-extrabold text-[#3D352E]">
          Porsi Pengeluaran per Kategori
        </h3>
        {report.categoryBreakdown.map((cat) => (
          <div
            key={cat.category}
            className="p-3 rounded-2xl bg-[#F7F3EB] border-2 border-[#E6DFD2] flex items-center justify-between gap-2 flex-wrap min-w-0"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <CategoryIcon category={cat.category} size={26} />
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-display font-extrabold text-[#3D352E] leading-snug break-words">
                  {cat.category}
                </p>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-white border border-[#E6DFD2]">
                  {cat.group === "need" ? "Kebutuhan" : "Keinginan"} •{" "}
                  {cat.percentage}%
                </span>
              </div>
            </div>
            <span className="font-display font-extrabold tabular-nums text-sm text-[#3D352E] shrink-0">
              {formatRupiah(cat.amount)}
            </span>
          </div>
        ))}
      </div>
    </CozyCard>
  );
}

export function TransactionDayFeed({
  dateStr,
  transactions,
  onAddClick,
}: {
  dateStr: string;
  transactions: TxList;
  onAddClick: () => void;
}) {
  const [showAll, setShowAll] = useState<boolean>(false);

  const formattedDate = parseLocalDate(dateStr).toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  const visibleTx = showAll ? transactions : transactions.slice(0, 5);

  return (
    <CozyCard tone="white" className="space-y-3.5">
      <div className="flex items-center justify-between gap-2 flex-wrap min-w-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <CozyIcon name="missions_scroll" size={26} />
          <div className="min-w-0">
            <h3 className="font-display text-base sm:text-lg font-extrabold text-[#3D352E] leading-snug break-words">
              Riwayat Struk & Rincian Kas ({formattedDate})
            </h3>
            <p className="text-xs font-bold text-[#7A6E65]">
              {transactions.length} transaksi tercatat pada tanggal ini
            </p>
          </div>
        </div>
        <TactileButton
          variant="matcha"
          size="sm"
          onClick={onAddClick}
          className="shrink-0"
        >
          <CozyIcon name="plus_record" size={16} /> + Catat Kas
        </TactileButton>
      </div>

      {transactions.length === 0 ? (
        <div className="p-6 rounded-2xl bg-[#F7F3EB] border-2 border-dashed border-[#D4C9B4] text-center space-y-2">
          <p className="font-display text-base font-extrabold text-[#3D352E]">
            Belum ada catatan kas di tanggal ini!
          </p>
          <p className="text-xs font-bold text-[#7A6E65]">
            Catat struk belanjamu secara Rinci (&ge;2 sub-item) untuk dapat +10
            Poin & +20 Stage XP!
          </p>
        </div>
      ) : (
        <div className="space-y-2.5 min-w-0">
          {visibleTx.map((tx) => (
            <ReceiptCardItem key={tx.id} tx={tx} />
          ))}
          {transactions.length > 5 && (
            <TactileButton
              variant="cream"
              size="sm"
              fullWidth
              onClick={() => setShowAll((prev) => !prev)}
            >
              {showAll
                ? <>Sembunyikan Sebagian <ChevronUp className="w-4 h-4" aria-hidden="true" /></>
                : <>Lihat Semua ({transactions.length} Transaksi) <ChevronDown className="w-4 h-4" aria-hidden="true" /></>}
            </TactileButton>
          )}
        </div>
      )}
    </CozyCard>
  );
}

export function ReceiptCardItem({
  tx,
}: {
  tx: TxList[number];
}) {
  const [expanded, setExpanded] = useState<boolean>(true);

  return (
    <div className="rounded-2xl border-2 border-[#E6DFD2] border-b-[4px] border-b-[#D4C9B4] bg-white p-3.5 transition-all min-w-0 max-w-full overflow-hidden">
      <div
        onClick={() => {
          if (tx.items && tx.items.length > 0) {
            soundEffects.tactileClick();
            setExpanded(!expanded);
          }
        }}
        className="flex items-start sm:items-center justify-between gap-3 cursor-pointer flex-wrap sm:flex-nowrap min-w-0"
      >
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div
            className={cn(
              "w-11 h-11 rounded-2xl border-2 flex items-center justify-center shrink-0",
              tx.type === "income"
                ? "bg-[#EFFBE6] border-[#C3EFA4]"
                : tx.type === "saving"
                ? "bg-[#EEF8FF] border-[#BCE3FF]"
                : tx.need_or_want === "need"
                ? "bg-[#EEF8FF] border-[#BCE3FF]"
                : "bg-[#FFF2F0] border-[#FFCDC6]"
            )}
          >
            <CategoryIcon category={tx.category} size={26} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 flex-wrap">
              <p className="font-display text-sm sm:text-base font-extrabold text-[#3D352E] leading-snug break-words">
                {tx.title}
              </p>
              {tx.is_itemized && (
                <span className="px-2 py-0.5 rounded-lg bg-[#FFFBEB] border border-[#FDE08D] text-[10px] font-display font-extrabold text-[#4A3500] inline-flex items-center gap-0.5 shrink-0">
                  <Sparkles className="w-3 h-3" /> Rinci
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 flex-wrap text-[11px] font-bold text-[#7A6E65] mt-0.5">
              <span>{tx.category}</span>
              {tx.points_earned > 0 && (
                <span className="inline-flex items-center gap-0.5 text-[#4A3500] bg-[#FFFBEB] px-1.5 py-0.2 rounded border border-[#FDE08D] font-display font-extrabold shrink-0">
                  <CozyIcon name="coin_rupiah" size={13} />+{tx.points_earned}{" "}
                  Poin
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 ml-auto">
          <span
            className={cn(
              "font-display text-sm sm:text-base font-extrabold tabular-nums break-words",
              tx.type === "income"
                ? "text-[#2E6F00]"
                : tx.type === "saving"
                ? "text-[#1565C0]"
                : "text-[#C83E2B]"
            )}
          >
            {tx.type === "income" ? "+" : tx.type === "saving" ? <GlyphInline name="piggy" className="mr-0.5" /> : "-"}
            {formatRupiah(tx.total_amount)}
          </span>
          {tx.items && tx.items.length > 0 && (
            <span className="p-1 rounded-lg bg-[#F7F3EB] border border-[#E6DFD2]">
              {expanded ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </span>
          )}
        </div>
      </div>

      <TransactionActions tx={tx} />

      {/* Sub-items receipt breakdown */}
      <AnimatePresence>
        {expanded && tx.items && tx.items.length > 0 && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="mt-3 pt-2.5 border-t-2 border-dashed border-[#E6DFD2] space-y-1.5">
              {tx.items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between text-xs font-bold text-[#7A6E65] gap-2 flex-wrap min-w-0"
                >
                  <span className="leading-snug break-words">
                    • {item.item_name}{" "}
                    <span className="text-[#3D352E]">x{item.quantity}</span>
                  </span>
                  <span className="tabular-nums font-extrabold text-[#3D352E] shrink-0">
                    {formatRupiah(item.subtotal)}
                  </span>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/**
 * V6.0 — Riwayat 7 hari dipisah PER HARI (bukan ditumpuk): grafik batang kecil di atas (ketuk batang untuk
 * membuka harinya), lalu satu grup lipat untuk setiap hari yang ada catatannya. Hari ini terbuka otomatis.
 */
export function WeekByDay({ transactions, today, dssl = 0 }: { transactions: TxList; today: string; dssl?: number }) {
  const days = React.useMemo(() => {
    const out: { date: string; txs: TxList; expense: number; income: number; saving: number }[] = [];
    for (let k = 6; k >= 0; k--) {
      const date = addDaysStr(today, -k);
      const txs = transactions.filter((t) => t.transaction_date === date);
      const sum = (type: string) => txs.filter((t) => t.type === type).reduce((s, t) => s + Number(t.total_amount), 0);
      out.push({ date, txs, expense: sum("expense"), income: sum("income"), saving: sum("saving") });
    }
    return out;
  }, [transactions, today]);
  const [openDay, setOpenDay] = useState<string | null>(today);
  const max = Math.max(1, dssl * 1.2, ...days.map((d) => d.expense * 1.05));
  const total = days.reduce((s, d) => s + d.expense, 0);
  const label = (d: string, opt: Intl.DateTimeFormatOptions) => parseLocalDate(d).toLocaleDateString("id-ID", opt);

  return (
    <div className="space-y-3 min-w-0">
      <div className="rounded-2xl bg-white border-2 border-[#E6DFD2] p-3">
        <div className="flex items-baseline justify-between gap-2">
          <p className="font-display text-sm font-extrabold text-[#3D352E]">7 hari terakhir</p>
          <p className="text-[11px] font-bold text-[#7A6E65] tabular-nums">keluar {formatRupiah(total)}</p>
        </div>
        <div className="relative mt-3 grid grid-cols-7 gap-1.5 items-end h-24" role="group" aria-label="Pengeluaran per hari">
          {dssl > 0 && (
            <span aria-hidden className="pointer-events-none absolute left-0 right-0 border-t-2 border-dashed border-[#FF9600]/70" style={{ bottom: `${(dssl / max) * 100}%` }}>
              <span className="absolute -top-4 right-0 text-[9px] font-extrabold text-[#9A4A00]">batas harian</span>
            </span>
          )}
          {days.map((d, i) => {
            const on = openDay === d.date;
            const over = dssl > 0 && d.expense > dssl;
            return (
              <button
                key={d.date}
                type="button"
                aria-pressed={on}
                aria-label={`${label(d.date, { weekday: "long", day: "numeric", month: "long" })}: keluar ${formatRupiah(d.expense)}`}
                onClick={() => {
                  soundEffects.tactileClick();
                  setOpenDay(d.date);
                  window.setTimeout(() => document.getElementById(`wk-${d.date}`)?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 60);
                }}
                className="h-full flex items-end justify-center cursor-pointer"
              >
                <motion.span
                  className={cn("w-full max-w-[28px] rounded-t-lg border-2 border-b-0", on ? "border-[#3D352E]" : "border-transparent")}
                  style={{ background: over ? "#FF8B7B" : d.date === today ? "#58CC02" : "#9BD3FF" }}
                  initial={{ height: 0 }}
                  animate={{ height: `${Math.max(d.expense > 0 ? 6 : 2, (d.expense / max) * 100)}%` }}
                  transition={{ duration: 0.6, delay: i * 0.06, ease: "easeOut" }}
                />
              </button>
            );
          })}
        </div>
        <div className="mt-1 grid grid-cols-7 gap-1.5 border-t-2 border-[#EFE8DA] pt-1" aria-hidden>
          {days.map((d) => (
            <span key={d.date} className={cn("text-center text-[10px] font-display font-extrabold truncate", d.date === today ? "text-[#2E6F00]" : "text-[#7A6E65]")}>
              {d.date === today ? "Hari ini" : label(d.date, { weekday: "short" })}
            </span>
          ))}
        </div>
      </div>

      <ul className="space-y-2">
        {[...days].reverse().map((d) => {
          const on = openDay === d.date;
          const empty = d.txs.length === 0;
          return (
            <li key={d.date} id={`wk-${d.date}`} className={cn("rounded-2xl border-2 bg-white overflow-hidden scroll-mt-24", on ? "border-[#9BD3FF]" : "border-[#EFE8DA]")}>
              <button
                type="button"
                aria-expanded={on}
                disabled={empty}
                onClick={() => {
                  soundEffects.tactileClick();
                  setOpenDay(on ? null : d.date);
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 text-left cursor-pointer disabled:cursor-default"
              >
                <span className={cn("shrink-0 w-10 h-10 rounded-xl grid place-items-center border-2 font-display leading-none", d.date === today ? "bg-[#EFFBE6] border-[#C3EFA4] text-[#2E6F00]" : "bg-[#F7F3EB] border-[#E6DFD2] text-[#3D352E]")}>
                  <span className="text-center">
                    <span className="block text-sm font-extrabold">{label(d.date, { day: "numeric" })}</span>
                    <span className="block text-[9px] font-extrabold uppercase">{label(d.date, { month: "short" })}</span>
                  </span>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-sm font-extrabold text-[#3D352E] capitalize">{d.date === today ? "Hari ini" : label(d.date, { weekday: "long" })}</span>
                  <span className="block text-[11px] font-bold text-[#7A6E65]">{empty ? "Tidak ada catatan" : `${d.txs.length} catatan`}</span>
                </span>
                <span className="shrink-0 text-right text-[11px] font-display font-extrabold tabular-nums leading-tight">
                  {d.expense > 0 && <span className={cn("block", dssl > 0 && d.expense > dssl ? "text-[#C83E2B]" : "text-[#3D352E]")}>-{formatRupiah(d.expense)}</span>}
                  {d.income > 0 && <span className="block text-[#2E6F00]">+{formatRupiah(d.income)}</span>}
                  {d.saving > 0 && <span className="block text-[#1E88E5]">nabung {formatRupiah(d.saving)}</span>}
                </span>
                {!empty && <ChevronDown className={cn("w-4 h-4 shrink-0 transition-transform", on && "rotate-180")} aria-hidden="true" />}
              </button>
              <AnimatePresence initial={false}>
                {on && !empty && (
                  <motion.div key="b" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }} className="overflow-hidden">
                    <div className="px-3 pb-3 space-y-2.5">
                      {d.txs.map((tx) => (
                        <ReceiptCardItem key={tx.id} tx={tx} />
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

"use client";

/**
 * Pantau Tiap Bulan (V5.8): membandingkan pemasukan, pengeluaran, dan uang yang ditabung selama 6 bulan terakhir.
 * Atas: bulan ini dibanding target. Tengah: grafik batang per bulan. Bawah: rincian tiap bulan + perubahan dari bulan lalu.
 * V6.1: tiap bulan di daftar bawah bisa dibuka untuk melihat catatan per hari (tampilan sama dengan "Catatan per hari"
 * di sisi Supervisor). Di sisi pengguna kas, tiap catatan bisa diedit dan dihapus lewat `renderActions`.
 */
import React, { useMemo, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { DayGroup, type TxActionsRenderer } from "@/components/supervisor/SupervisorJournal";
import type { TransactionRecord } from "@/lib/spending-detective";
import { soundEffects } from "@/lib/sound-effects";
import { CozyCard, ChunkyProgressBar, formatRupiah } from "@/components/ui/CozyPrimitives";
import { GlyphInline } from "@/components/illustrations/GlyphIcons";
import { deltaPct, monthLabel, monthlyTrend } from "@/lib/finance/trend";
import type { FinTx } from "@/lib/finance/types";
import { cn, formatCompactRupiah } from "@/lib/utils";

const SERIES = [
  { id: "income", label: "Pemasukan", bar: "bg-[#58CC02]", text: "text-[#2E6F00]" },
  { id: "expense", label: "Pengeluaran", bar: "bg-[#FF8B7B]", text: "text-[#C83E2B]" },
  { id: "saved", label: "Ditabung", bar: "bg-[#38B6FF]", text: "text-[#1565C0]" },
] as const;

function Delta({ now, before, goodWhenUp }: { now: number; before: number; goodWhenUp: boolean }) {
  const d = deltaPct(now, before);
  if (d === null || d === 0) return <span className="text-[10px] font-bold text-[#7A6E65]">{d === 0 ? "sama" : "—"}</span>;
  const good = d > 0 === goodWhenUp;
  return (
    <span className={cn("inline-flex items-center gap-0.5 text-[10px] font-display font-extrabold tabular-nums", good ? "text-[#2E6F00]" : "text-[#C83E2B]")}>
      <GlyphInline name={d > 0 ? "chevron_up" : "chevron_down"} className="w-3 h-3" /> {Math.abs(d)}%
    </span>
  );
}

function MonthDetail({ monthKey, transactions, userId, today, dssl, monthlyBudget, renderActions }: { monthKey: string; transactions: readonly FinTx[]; userId: string; today: string; dssl: number; monthlyBudget: number; renderActions?: TxActionsRenderer }) {
  const [showAll, setShowAll] = useState(false);
  const days = useMemo(() => {
    const map = new Map<string, TransactionRecord[]>();
    for (const t of transactions) {
      if (t.user_id !== userId || t.type === "adjustment" || !t.transaction_date.startsWith(monthKey)) continue;
      const list = map.get(t.transaction_date) ?? [];
      list.push(t as unknown as TransactionRecord);
      map.set(t.transaction_date, list);
    }
    for (const list of map.values()) list.sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
    return [...map.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1));
  }, [transactions, userId, monthKey]);
  const visible = showAll ? days : days.slice(0, 5);
  if (days.length === 0) return <p className="p-4 rounded-2xl bg-[#FBF8F2] text-center text-xs font-bold text-[#7A6E65]">Belum ada catatan di bulan ini.</p>;
  return (
    <div className="space-y-2">
      {visible.map(([d, txs], k) => (
        <DayGroup key={d} date={d} txs={txs} today={today} dssl={dssl} monthlyBudget={monthlyBudget} defaultOpen={k === 0} renderActions={renderActions} />
      ))}
      {days.length > 5 && (
        <button type="button" onClick={() => setShowAll((v) => !v)} className="w-full py-2 rounded-xl bg-[#F7F3EB] border-2 border-[#E6DFD2] font-display text-xs font-extrabold text-[#3D352E] cursor-pointer">
          {showAll ? "Tampilkan lebih sedikit" : `Lihat ${days.length - 5} hari lainnya`}
        </button>
      )}
    </div>
  );
}

export function MonthlyTrend({ transactions, userId, today, monthlyBudget, savingTarget, dssl = 0, renderActions }: { transactions: readonly FinTx[]; userId: string; today: string; monthlyBudget: number; savingTarget: number; dssl?: number; renderActions?: TxActionsRenderer }) {
  const [expanded, setExpanded] = useState<string | null>(null);
  const rows = useMemo(() => monthlyTrend(transactions, userId, today.slice(0, 7), 6), [transactions, userId, today]);
  const [pick, setPick] = useState<string>(rows[rows.length - 1].key);
  const sel = rows.find((r) => r.key === pick) ?? rows[rows.length - 1];
  const prev = rows[rows.findIndex((r) => r.key === sel.key) - 1];
  const max = Math.max(1, ...rows.flatMap((r) => [r.income, r.expense, r.saved]));
  const isCurrent = sel.key === today.slice(0, 7);
  const base = Math.max(monthlyBudget, sel.income);

  return (
    <CozyCard tone="white" className="space-y-4 min-w-0">
      <div className="min-w-0">
        <h2 className="font-display text-xl font-extrabold text-[#3D352E] leading-snug">Pantau Tiap Bulan</h2>
        <p className="text-xs font-bold text-[#7A6E65]">Bandingkan pemasukan, pengeluaran, dan tabunganmu selama 6 bulan terakhir.</p>
      </div>

      {/* grafik batang */}
      <div>
        <div className="flex items-end justify-between gap-1.5 h-40 px-1" role="img" aria-label="Grafik pemasukan, pengeluaran, dan tabungan 6 bulan terakhir">
          {rows.map((r) => {
            const on = r.key === sel.key;
            return (
              <button key={r.key} type="button" onClick={() => setPick(r.key)} aria-pressed={on} aria-label={`${monthLabel(r.key, true)}`} className={cn("flex-1 min-w-0 h-full flex items-end justify-center gap-0.5 rounded-xl px-0.5 pb-0.5 cursor-pointer transition-colors", on ? "bg-[#EEF8FF]" : "hover:bg-[#F7F3EB]")}>
                {SERIES.map((s) => {
                  const v = r[s.id];
                  return <span key={s.id} className={cn("w-full max-w-[14px] rounded-t-md min-h-[2px] transition-all", s.bar, v === 0 && "opacity-25")} style={{ height: `${Math.max(2, (v / max) * 100)}%` }} title={`${s.label}: ${formatRupiah(v)}`} />;
                })}
              </button>
            );
          })}
        </div>
        <div className="flex justify-between gap-1.5 px-1 mt-1">
          {rows.map((r) => (
            <span key={r.key} className={cn("flex-1 text-center text-[10px] font-display font-extrabold truncate", r.key === sel.key ? "text-[#1565C0]" : "text-[#7A6E65]")}>{r.label}</span>
          ))}
        </div>
        <div className="flex items-center justify-center gap-3 flex-wrap mt-2">
          {SERIES.map((s) => (
            <span key={s.id} className="inline-flex items-center gap-1 text-[10px] font-bold text-[#7A6E65]"><span className={cn("w-2.5 h-2.5 rounded-sm", s.bar)} /> {s.label}</span>
          ))}
        </div>
      </div>

      {/* bulan terpilih */}
      <div className="rounded-2xl bg-[#F7F3EB] border-2 border-[#E6DFD2] p-3.5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <p className="font-display text-base font-extrabold text-[#3D352E]">{monthLabel(sel.key, true)}{isCurrent ? " (bulan ini)" : ""}</p>
          <span className="text-[11px] font-bold text-[#7A6E65]">{sel.txCount} catatan</span>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {SERIES.map((s) => (
            <div key={s.id} className="rounded-xl bg-white border border-[#E6DFD2] p-2 min-w-0">
              <p className="text-[10px] font-bold text-[#7A6E65]">{s.label}</p>
              <p className={cn("font-display text-sm font-extrabold tabular-nums break-words", s.text)}>{formatRupiah(sel[s.id])}</p>
              {prev && <Delta now={sel[s.id]} before={prev[s.id]} goodWhenUp={s.id !== "expense"} />}
            </div>
          ))}
        </div>
        <ChunkyProgressBar value={Math.min(sel.expense, base)} max={Math.max(1, base)} variant={sel.expense > base * 0.9 ? "peach" : "matcha"} label="Pengeluaran vs uang bulanan" showFraction />
        {savingTarget > 0 && <ChunkyProgressBar value={Math.min(sel.saved, savingTarget)} max={savingTarget} variant="sky" label="Tabungan vs target" showFraction />}
        <p className="text-xs font-bold text-[#3D352E] leading-relaxed">
          Sisa uang setelah dikurangi pengeluaran dan tabungan: <span className={cn("font-display font-extrabold tabular-nums", sel.left >= 0 ? "text-[#2E6F00]" : "text-[#C83E2B]")}>{sel.left < 0 ? "-" : ""}{formatRupiah(Math.abs(sel.left))}</span>
        </p>
      </div>

      {/* daftar tiap bulan */}
      <MotionConfig reducedMotion="user">
        <p className="text-[11px] font-bold text-[#7A6E65]">Ketuk bulan untuk melihat catatan per hari{renderActions ? ", lalu ketuk catatan untuk mengubah atau menghapusnya" : ""}.</p>
        <ul className="space-y-1.5" aria-label="Rincian per bulan">
          {[...rows].reverse().map((r) => {
            const isOpen = expanded === r.key;
            return (
              <li key={r.key} className="space-y-1.5">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => {
                    soundEffects.tactileClick();
                    setPick(r.key);
                    setExpanded(isOpen ? null : r.key);
                  }}
                  className={cn("w-full grid grid-cols-[3.5rem_1fr_1fr_1fr_1rem] items-center gap-2 rounded-xl border-2 px-2.5 py-2 text-left cursor-pointer min-w-0", r.key === sel.key ? "bg-white border-[#38B6FF]" : "bg-white border-[#EFE9DC] hover:border-[#BCE3FF]")}
                >
                  <span className="font-display text-xs font-extrabold text-[#3D352E]">{r.label}</span>
                  <span className="text-[11px] font-extrabold tabular-nums text-[#2E6F00] truncate">+{formatCompactRupiah(r.income, { withPrefix: false })}</span>
                  <span className="text-[11px] font-extrabold tabular-nums text-[#C83E2B] truncate">-{formatCompactRupiah(r.expense, { withPrefix: false })}</span>
                  <span className="text-[11px] font-extrabold tabular-nums text-[#1565C0] truncate">{formatCompactRupiah(r.saved, { withPrefix: false })}</span>
                  <motion.span animate={{ rotate: isOpen ? 180 : 0 }} className="text-[#A39A90]">
                    <GlyphInline name="chevron_down" className="w-3.5 h-3.5" />
                  </motion.span>
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                      <MonthDetail monthKey={r.key} transactions={transactions} userId={userId} today={today} dssl={dssl} monthlyBudget={monthlyBudget} renderActions={renderActions} />
                    </motion.div>
                  )}
                </AnimatePresence>
              </li>
            );
          })}
        </ul>
      </MotionConfig>
    </CozyCard>
  );
}

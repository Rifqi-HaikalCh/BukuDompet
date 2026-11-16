"use client";

/**
 * Kalender Ringkasan Kas Harian (V5.8). Ringkas = satu baris minggu yang memuat tanggal terpilih;
 * diperluas = kalender satu bulan penuh. Ketuk tanggal untuk melihat Struk & Rincian Kas hari itu.
 * Tiap tanggal menandai ada pengeluaran (merah), pemasukan (hijau), atau tabungan (biru).
 */
import React, { useMemo, useState } from "react";
import { GlyphInline } from "@/components/illustrations/GlyphIcons";
import { addDaysStr, parseLocalDate, startOfWeekStr } from "@/lib/dates";
import { soundEffects } from "@/lib/sound-effects";
import { cn, formatCompactRupiah } from "@/lib/utils";

interface Tx {
  transaction_date: string;
  type: string;
  total_amount: number;
}

const DOW = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];
const pad2 = (n: number) => String(n).padStart(2, "0");

interface DayInfo {
  expense: number;
  income: number;
  saving: number;
  count: number;
}

export function CashCalendar({ transactions, selected, onSelect, today, freezeDates = [], zeroDates = [], dssl }: { transactions: readonly Tx[]; selected: string; onSelect: (d: string) => void; today: string; freezeDates?: readonly string[]; zeroDates?: readonly string[]; dssl?: number }) {
  const [expanded, setExpanded] = useState(false);
  // bulan yang sedang dilihat (YYYY-MM) saat diperluas; mengikuti tanggal terpilih saat dibuka
  const [viewMonth, setViewMonth] = useState<string>(selected.slice(0, 7));

  const byDay = useMemo(() => {
    const m = new Map<string, DayInfo>();
    for (const t of transactions) {
      const d = m.get(t.transaction_date) ?? { expense: 0, income: 0, saving: 0, count: 0 };
      const a = Number(t.total_amount) || 0;
      if (t.type === "expense") d.expense += a;
      else if (t.type === "income") d.income += a;
      else if (t.type === "saving") d.saving += a;
      d.count += 1;
      m.set(t.transaction_date, d);
    }
    return m;
  }, [transactions]);

  const weekStart = startOfWeekStr(selected);
  const weekCells = Array.from({ length: 7 }, (_, i) => addDaysStr(weekStart, i));

  const [vy, vm] = viewMonth.split("-").map(Number);
  const monthCells = useMemo(() => {
    const first = `${vy}-${pad2(vm)}-01`;
    const lead = (parseLocalDate(first).getDay() + 6) % 7;
    const days = new Date(vy, vm, 0).getDate();
    const cells: (string | null)[] = Array.from({ length: lead }, () => null);
    for (let d = 1; d <= days; d++) cells.push(`${vy}-${pad2(vm)}-${pad2(d)}`);
    while (cells.length % 7 !== 0) cells.push(null);
    return cells;
  }, [vy, vm]);

  const monthTitle = parseLocalDate(`${vy}-${pad2(vm)}-01`).toLocaleDateString("id-ID", { month: "long", year: "numeric" });
  const shiftMonth = (delta: number) => {
    soundEffects.tactileClick();
    const idx = vy * 12 + (vm - 1) + delta;
    setViewMonth(`${Math.floor(idx / 12)}-${pad2((idx % 12) + 1)}`);
  };
  const shiftWeek = (delta: number) => {
    soundEffects.tactileClick();
    const next = addDaysStr(selected, delta * 7);
    onSelect(next > today ? today : next);
  };

  const cell = (d: string | null, key: string) => {
    if (!d) return <span key={key} aria-hidden="true" />;
    const info = byDay.get(d);
    const isSel = d === selected;
    const future = d > today;
    const isToday = d === today;
    const frozen = freezeDates.includes(d);
    const zero = zeroDates.includes(d);
    const over = Boolean(info && dssl && info.expense > dssl * 1.05);
    return (
      <button
        key={key}
        type="button"
        disabled={future}
        aria-pressed={isSel}
        aria-label={`${parseLocalDate(d).toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long" })}${info ? `, ${info.count} catatan` : ", tidak ada catatan"}`}
        onClick={() => {
          soundEffects.tactileClick();
          onSelect(d);
        }}
        className={cn(
          "relative flex flex-col items-center justify-start gap-0.5 rounded-xl border-2 py-1.5 min-h-[3.4rem] min-w-0 transition-colors",
          isSel ? "bg-[#38B6FF] border-[#1E88E5] text-[#12324D]" : over ? "bg-[#FFF2F0] border-[#FFA89C] text-[#8F2A1B]" : frozen ? "bg-[#E3F4FF] border-[#9AD2FF] text-[#12324D]" : zero ? "bg-[#EFFBE6] border-[#C3EFA4] text-[#2E6F00]" : isToday ? "bg-[#FFFBEB] border-[#FDE08D] text-[#4A3500]" : "bg-white border-[#EFE9DC] text-[#3D352E]",
          future ? "opacity-35 cursor-not-allowed" : "cursor-pointer hover:border-[#38B6FF]"
        )}
      >
        <span className="font-display text-sm font-extrabold tabular-nums leading-none">{Number(d.slice(8))}</span>
        {frozen && <GlyphInline name="snowflake" className="w-3 h-3 text-[#1E88E5]" />}
        {zero && !frozen && <GlyphInline name="star" className="w-3 h-3 text-[#46A302]" />}
        {info ? (
          <>
            <span className="flex items-center gap-0.5" aria-hidden="true">
              {info.expense > 0 && <span className="w-1.5 h-1.5 rounded-full bg-[#E06353]" />}
              {info.income > 0 && <span className="w-1.5 h-1.5 rounded-full bg-[#58CC02]" />}
              {info.saving > 0 && <span className="w-1.5 h-1.5 rounded-full bg-[#1E88E5]" />}
            </span>
            {info.expense > 0 && <span className={cn("text-[9px] font-extrabold tabular-nums leading-none truncate max-w-full px-0.5", isSel ? "text-[#12324D]" : "text-[#C83E2B]")}>{formatCompactRupiah(info.expense, { withPrefix: false })}</span>}
          </>
        ) : null}
      </button>
    );
  };

  return (
    <div className="rounded-3xl bg-white border-2 border-[#E6DFD2] border-b-[4px] border-b-[#D4C9B4] p-3 space-y-2.5 min-w-0">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <button type="button" aria-label={expanded ? "Bulan sebelumnya" : "Minggu sebelumnya"} onClick={() => (expanded ? shiftMonth(-1) : shiftWeek(-1))} className="p-2 rounded-xl bg-[#F7F3EB] border border-[#E6DFD2] cursor-pointer">
            <GlyphInline name="chevron_left" className="w-4 h-4" />
          </button>
          <span className="font-display text-sm font-extrabold text-[#3D352E] truncate px-1">
            {expanded ? monthTitle : `${parseLocalDate(weekStart).toLocaleDateString("id-ID", { day: "numeric", month: "short" })} – ${parseLocalDate(addDaysStr(weekStart, 6)).toLocaleDateString("id-ID", { day: "numeric", month: "short" })}`}
          </span>
          <button
            type="button"
            aria-label={expanded ? "Bulan berikutnya" : "Minggu berikutnya"}
            disabled={expanded ? `${vy}-${pad2(vm)}` >= today.slice(0, 7) : addDaysStr(weekStart, 7) > today}
            onClick={() => (expanded ? shiftMonth(1) : shiftWeek(1))}
            className="p-2 rounded-xl bg-[#F7F3EB] border border-[#E6DFD2] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <GlyphInline name="chevron_right" className="w-4 h-4" />
          </button>
        </div>
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => {
            soundEffects.tactileClick();
            if (!expanded) setViewMonth(selected.slice(0, 7));
            setExpanded((v) => !v);
          }}
          className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#EEF8FF] border-2 border-[#BCE3FF] font-display text-xs font-extrabold text-[#1565C0] cursor-pointer"
        >
          {expanded ? "Ringkas" : "1 Bulan"}
          <GlyphInline name={expanded ? "chevron_up" : "chevron_down"} className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center" role="presentation">
        {DOW.map((d) => (
          <span key={d} className="text-[10px] font-display font-extrabold uppercase text-[#7A6E65]">{d}</span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1" role="group" aria-label="Pilih tanggal">
        {expanded ? monthCells.map((d, i) => cell(d, `m${i}`)) : weekCells.map((d) => cell(d, d))}
      </div>

      <div className="flex items-center gap-3 flex-wrap text-[10px] font-bold text-[#7A6E65] pt-0.5">
        <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[#E06353]" /> Pengeluaran</span>
        <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[#58CC02]" /> Pemasukan</span>
        <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[#1E88E5]" /> Tabungan</span>
        {dssl ? <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-sm bg-[#FFCDC6] border border-[#FFA89C]" /> Lewat jatah harian</span> : null}
        {freezeDates.length > 0 && <span className="inline-flex items-center gap-1"><GlyphInline name="snowflake" className="w-3 h-3 text-[#1E88E5]" /> Perisai es</span>}
        {zeroDates.length > 0 && <span className="inline-flex items-center gap-1"><GlyphInline name="star" className="w-3 h-3 text-[#46A302]" /> Hari hemat</span>}
      </div>
    </div>
  );
}

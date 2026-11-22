"use client";

/**
 * Jurnal & Kalender Supervisor (V6.1, dirancang ulang untuk dipindai cepat):
 *  - Satu baris per catatan: ikon kategori, judul, kategori, titik Kebutuhan/Jajan, jumlah. Rincian barang hanya
 *    dibuka bila diketuk (dan hanya bila isinya berbeda dari judul), jadi daftar tidak penuh teks berulang.
 *  - Catatan dikelompokkan per hari dengan total harian; hari yang lewat batas aman diberi tanda merah.
 *  - "Perlu dicek": nominal yang janggal (mis. Rp2) disorot kuning di atas dan pada barisnya.
 *  - Ringkasan periode satu bar saja (keluar, masuk, sisa aman) sebagai pengganti tiga kotak besar.
 */
import React, { useMemo, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { CategoryIcon } from "@/components/illustrations/CozyIcons";
import { GlyphInline } from "@/components/illustrations/GlyphIcons";
import { formatRupiah } from "@/components/ui/CozyPrimitives";
import { checkOddAmount } from "@/lib/finance/amount-sanity";
import { addDaysStr, localDateStr, parseLocalDate } from "@/lib/dates";
import { soundEffects } from "@/lib/sound-effects";
import { cn, formatCompactRupiah } from "@/lib/utils";
import type { TransactionRecord } from "@/lib/spending-detective";

type Period = "today" | "week" | "month" | "calendar";
type Kind = "all" | "expense" | "income" | "saving";

const PERIODS: { id: Period; label: string }[] = [
  { id: "today", label: "Hari ini" },
  { id: "week", label: "7 hari" },
  { id: "month", label: "Bulan ini" },
  { id: "calendar", label: "Kalender" },
];
const KINDS: { id: Kind; label: string; dot: string }[] = [
  { id: "all", label: "Semua", dot: "bg-[#A39A90]" },
  { id: "expense", label: "Keluar", dot: "bg-[#FF6B57]" },
  { id: "income", label: "Masuk", dot: "bg-[#58CC02]" },
  { id: "saving", label: "Tabung", dot: "bg-[#38B6FF]" },
];

const dayLabel = (d: string, today: string) => {
  const base = parseLocalDate(d).toLocaleDateString("id-ID", { weekday: "short", day: "numeric", month: "short" });
  if (d === today) return `Hari ini • ${base}`;
  if (d === addDaysStr(today, -1)) return `Kemarin • ${base}`;
  return base;
};

const isCounted = (t: TransactionRecord) => t.verificationStatus !== "rejected" && t.type !== "adjustment";

/* ───────────── Baris satu catatan ───────────── */

/** Tombol tambahan di bawah rincian catatan (mis. Edit & Hapus di sisi pengguna kas). */
export type TxActionsRenderer = (tx: TransactionRecord) => React.ReactNode;

function TxRow({ tx, monthlyBudget, renderActions }: { tx: TransactionRecord; monthlyBudget: number; renderActions?: TxActionsRenderer }) {
  const [open, setOpen] = useState(false);
  const items = tx.items ?? [];
  // Rincian hanya berguna bila berbeda dari judul (satu barang bernama sama = informasi berulang).
  const hasItems = items.length > 1 || (items.length === 1 && items[0].item_name.trim().toLowerCase() !== tx.title.trim().toLowerCase());
  // Dengan tombol aksi, setiap baris bisa dibuka (untuk Edit/Hapus) walau tanpa rincian barang.
  const hasDetail = hasItems || Boolean(renderActions);
  const kind = tx.type === "income" ? "income" : tx.type === "saving" ? "saving" : "expense";
  const odd = checkOddAmount(Number(tx.total_amount), { kind, monthlyBudget });
  const sign = kind === "income" ? "+" : kind === "saving" ? "" : "−";
  const tone = kind === "income" ? "text-[#2E6F00]" : kind === "saving" ? "text-[#1565C0]" : "text-[#C83E2B]";
  const pending = tx.verificationStatus === "pending_supervisor";

  return (
    <li className={cn("rounded-xl", odd && "bg-[#FFF8DC]")}>
      <button
        type="button"
        disabled={!hasDetail}
        aria-expanded={hasDetail ? open : undefined}
        onClick={() => {
          soundEffects.tactileClick();
          setOpen((o) => !o);
        }}
        className={cn("w-full flex items-center gap-2.5 px-2 py-2 rounded-xl text-left min-w-0", hasDetail ? "cursor-pointer hover:bg-[#F7F3EB]" : "cursor-default")}
      >
        <span className="w-8 h-8 rounded-lg bg-[#F7F3EB] grid place-items-center shrink-0">
          <CategoryIcon category={tx.category} size={20} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5 min-w-0">
            <span className="font-display text-[13px] font-extrabold text-[#3D352E] truncate">{tx.title}</span>
            {odd && <span className="shrink-0 px-1.5 py-px rounded-md bg-[#FFC800] text-[#4A3500] text-[9px] font-extrabold uppercase">Cek</span>}
            {pending && <span className="shrink-0 px-1.5 py-px rounded-md bg-[#FFF3C4] text-[#8A6A00] text-[9px] font-extrabold">menunggu</span>}
          </span>
          <span className="flex items-center gap-1.5 text-[11px] font-bold text-[#7A6E65] min-w-0">
            {kind === "expense" && <span className={cn("w-1.5 h-1.5 rounded-full shrink-0", tx.need_or_want === "need" ? "bg-[#58CC02]" : "bg-[#FF9F43]")} aria-label={tx.need_or_want === "need" ? "Kebutuhan" : "Jajan"} />}
            <span className="truncate">{tx.category}</span>
            {hasItems && <span className="shrink-0 text-[#1E88E5]">• {items.length} barang</span>}
          </span>
        </span>
        <span className={cn("font-display text-sm font-extrabold tabular-nums shrink-0", tone)}>
          {kind === "saving" && <GlyphInline name="piggy" className="mr-0.5" />}
          {sign}
          {formatRupiah(Number(tx.total_amount))}
        </span>
        {hasDetail && (
          <motion.span animate={{ rotate: open ? 180 : 0 }} className="shrink-0 text-[#A39A90]">
            <GlyphInline name="chevron_down" className="w-3.5 h-3.5" />
          </motion.span>
        )}
      </button>
      {odd && <p className="px-2 pb-1.5 -mt-1 pl-[52px] text-[10px] font-bold text-[#8A6A00]">{odd.message}</p>}
      <AnimatePresence initial={false}>
        {open && hasDetail && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden ml-[52px] mr-2 mb-2">
          {hasItems && (
          <ul className="border-l-2 border-dashed border-[#E6DFD2] pl-2.5 space-y-0.5">
            {items.map((it) => (
              <li key={it.id} className="flex items-center justify-between gap-2 text-[11px] font-bold text-[#5E544B]">
                <span className="truncate">
                  {it.item_name}
                  {it.quantity > 1 && <span className="text-[#A39A90]"> ×{it.quantity}</span>}
                </span>
                <span className="tabular-nums shrink-0">{formatRupiah(Number(it.subtotal ?? it.quantity * it.unit_price))}</span>
              </li>
            ))}
          </ul>
          )}
          {renderActions?.(tx)}
          </motion.div>
        )}
      </AnimatePresence>
    </li>
  );
}

/* ───────────── Kelompok per hari ───────────── */

export function DayGroup({ date, txs, today, dssl, monthlyBudget, defaultOpen, renderActions }: { date: string; txs: TransactionRecord[]; today: string; dssl: number; monthlyBudget: number; defaultOpen: boolean; renderActions?: TxActionsRenderer }) {
  const [open, setOpen] = useState(defaultOpen);
  const counted = txs.filter(isCounted);
  const out = counted.filter((t) => t.type === "expense").reduce((s, t) => s + Number(t.total_amount), 0);
  const inc = counted.filter((t) => t.type === "income").reduce((s, t) => s + Number(t.total_amount), 0);
  const over = dssl > 0 && out > dssl;
  if (txs.length === 0) {
    // Hari tanpa catatan: satu baris tipis, tidak perlu dibuka.
    return (
      <div className="flex items-center gap-2 px-3 py-1.5 rounded-2xl border-2 border-dashed border-[#EFE8DA] text-[11px] font-bold text-[#A39A90]">
        <span className="w-2 h-2 rounded-full bg-[#D4C9B4] shrink-0" />
        <span className="font-display font-extrabold capitalize flex-1 min-w-0 truncate">{dayLabel(date, today)}</span>
        <span>tidak ada catatan</span>
      </div>
    );
  }
  return (
    <section className="rounded-2xl bg-white border-2 border-[#EFE8DA] overflow-hidden">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => {
          soundEffects.tactileClick();
          setOpen((o) => !o);
        }}
        className="w-full flex items-center gap-2 px-3 py-2 bg-[#FBF8F2] hover:bg-[#F7F3EB] cursor-pointer text-left"
      >
        <span className={cn("w-2 h-2 rounded-full shrink-0", over ? "bg-[#FF6B57]" : "bg-[#58CC02]")} />
        <span className="font-display text-xs font-extrabold text-[#3D352E] capitalize flex-1 min-w-0 truncate">{dayLabel(date, today)}</span>
        <span className="hidden sm:inline text-[10px] font-bold text-[#A39A90] shrink-0">{txs.length} catatan</span>
        {inc > 0 && <span className="font-display text-xs font-extrabold tabular-nums text-[#2E6F00] shrink-0">+{formatCompactRupiah(inc)}</span>}
        <span className={cn("font-display text-xs font-extrabold tabular-nums shrink-0", over ? "text-[#C83E2B]" : "text-[#3D352E]")}>−{formatRupiah(out)}</span>
        <motion.span animate={{ rotate: open ? 180 : 0 }} className="shrink-0">
          <GlyphInline name="chevron_down" className="w-3.5 h-3.5" />
        </motion.span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }} className="overflow-hidden">
            <ul className="p-1 divide-y divide-[#F3EEE4]">
              {txs.map((t) => (
                <TxRow key={t.id} tx={t} monthlyBudget={monthlyBudget} renderActions={renderActions} />
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

/* ───────────── Ringkasan periode (satu bar) ───────────── */

function PeriodBar({ out, inc, limit, limitLabel }: { out: number; inc: number; limit: number; limitLabel: string }) {
  const ratio = limit > 0 ? out / limit : 0;
  const bar = ratio > 1 ? "bg-[#FF6B57]" : ratio > 0.8 ? "bg-[#FFC800]" : "bg-[#58CC02]";
  return (
    <div className="rounded-2xl bg-[#FBF8F2] border-2 border-[#EFE8DA] p-3 space-y-2">
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <span className="text-[11px] font-bold text-[#7A6E65]">
          Keluar <b className="font-display text-base font-extrabold tabular-nums text-[#C83E2B]">−{formatRupiah(out)}</b>
        </span>
        <span className="text-[11px] font-bold text-[#7A6E65]">
          Masuk <b className="font-display text-sm font-extrabold tabular-nums text-[#2E6F00]">+{formatRupiah(inc)}</b>
        </span>
        {limit > 0 && (
          <span className="ml-auto text-[11px] font-bold text-[#7A6E65]">
            {ratio > 1 ? "Lewat" : "Sisa"} {limitLabel}{" "}
            <b className={cn("font-display text-sm font-extrabold tabular-nums", ratio > 1 ? "text-[#C83E2B]" : "text-[#3D352E]")}>{formatRupiah(Math.abs(limit - out))}</b>
          </span>
        )}
      </div>
      {limit > 0 && (
        <div className="h-2 rounded-full bg-white border border-[#EFE8DA] overflow-hidden" role="img" aria-label={`Terpakai ${Math.round(ratio * 100)} persen dari ${limitLabel}`}>
          <motion.div className={cn("h-full rounded-full", bar)} initial={{ width: 0 }} animate={{ width: `${Math.min(100, ratio * 100)}%` }} transition={{ duration: 0.6 }} />
        </div>
      )}
    </div>
  );
}

/* ───────────── Komponen utama ───────────── */

export function SupervisorJournal({
  transactions,
  dssl,
  weeklyLimit,
  monthlyBudget,
  freezeDates,
  zeroSpendDates,
}: {
  transactions: TransactionRecord[];
  dssl: number;
  weeklyLimit: number;
  monthlyBudget: number;
  freezeDates: string[];
  zeroSpendDates: string[];
}) {
  const today = localDateStr(0);
  const [period, setPeriod] = useState<Period>("today");
  const [kind, setKind] = useState<Kind>("all");
  const [showAllDays, setShowAllDays] = useState(false);
  const [calMonth, setCalMonth] = useState(today.slice(0, 7));
  const [calDate, setCalDate] = useState(today);

  const range = useMemo(() => {
    if (period === "today") return { start: today, end: today };
    if (period === "week") return { start: addDaysStr(today, -6), end: today };
    if (period === "month") return { start: `${today.slice(0, 7)}-01`, end: today };
    return { start: calDate, end: calDate };
  }, [period, today, calDate]);

  const inRange = useMemo(() => transactions.filter((t) => t.transaction_date >= range.start && t.transaction_date <= range.end && t.type !== "adjustment"), [transactions, range]);
  const shown = useMemo(() => (kind === "all" ? inRange : inRange.filter((t) => t.type === kind)).sort((a, b) => (a.transaction_date === b.transaction_date ? (a.created_at < b.created_at ? 1 : -1) : a.transaction_date < b.transaction_date ? 1 : -1)), [inRange, kind]);
  const counted = inRange.filter(isCounted);
  const out = counted.filter((t) => t.type === "expense").reduce((s, t) => s + Number(t.total_amount), 0);
  const inc = counted.filter((t) => t.type === "income").reduce((s, t) => s + Number(t.total_amount), 0);
  const limit = period === "week" ? weeklyLimit : period === "month" ? monthlyBudget : dssl;
  const limitLabel = period === "week" ? "jatah 7 hari" : period === "month" ? "uang bulanan" : "batas aman";

  const odd = shown.filter((t) => checkOddAmount(Number(t.total_amount), { kind: t.type === "income" ? "income" : t.type === "saving" ? "saving" : "expense", monthlyBudget }));

  // Kelompokkan per hari. Mode 7 hari menampilkan juga hari tanpa catatan agar "Rp0" terlihat.
  const days = useMemo(() => {
    const map = new Map<string, TransactionRecord[]>();
    if (period === "week") for (let k = 0; k < 7; k++) map.set(addDaysStr(today, -k), []);
    for (const t of shown) {
      const list = map.get(t.transaction_date) ?? [];
      list.push(t);
      map.set(t.transaction_date, list);
    }
    return [...map.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1));
  }, [shown, period, today]);
  const visibleDays = period === "month" && !showAllDays ? days.slice(0, 5) : days;

  // Bulan ini: kebutuhan vs jajan dalam satu bar bertumpuk.
  const needs = counted.filter((t) => t.type === "expense" && t.need_or_want === "need").reduce((s, t) => s + Number(t.total_amount), 0);
  const wants = Math.max(0, out - needs);

  // Kalender
  const calCells = useMemo(() => {
    const [y, m] = calMonth.split("-").map(Number);
    const first = new Date(y, m - 1, 1);
    const daysIn = new Date(y, m, 0).getDate();
    const offset = (first.getDay() + 6) % 7;
    const cells: ({ date: string; day: number; out: number; n: number; status: "safe" | "warn" | "freeze" | "zero" | "empty" } | null)[] = Array.from({ length: offset }, () => null);
    for (let d = 1; d <= daysIn; d++) {
      const date = `${calMonth}-${String(d).padStart(2, "0")}`;
      const dayTx = transactions.filter((t) => t.transaction_date === date && isCounted(t));
      const o = dayTx.filter((t) => t.type === "expense").reduce((s, t) => s + Number(t.total_amount), 0);
      const status = freezeDates.includes(date) ? "freeze" : zeroSpendDates.includes(date) ? "zero" : dayTx.length === 0 ? "empty" : dssl > 0 && o > dssl ? "warn" : "safe";
      cells.push({ date, day: d, out: o, n: dayTx.length, status });
    }
    return cells;
  }, [calMonth, transactions, freezeDates, zeroSpendDates, dssl]);
  const shiftMonth = (d: number) => {
    const [y, m] = calMonth.split("-").map(Number);
    const n = new Date(y, m - 1 + d, 1);
    setCalMonth(`${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, "0")}`);
  };

  const list = (
    <div className="space-y-2">
      {visibleDays.length === 0 || (period !== "week" && shown.length === 0) ? (
        <p className="p-5 rounded-2xl bg-[#FBF8F2] text-center text-xs font-bold text-[#7A6E65]">Belum ada catatan untuk pilihan ini.</p>
      ) : (
        visibleDays.map(([d, txs], k) => <DayGroup key={`${period}-${d}`} date={d} txs={txs} today={today} dssl={dssl} monthlyBudget={monthlyBudget} defaultOpen={period !== "month" || k === 0} />)
      )}
      {period === "month" && days.length > 5 && (
        <button type="button" onClick={() => setShowAllDays((v) => !v)} className="w-full py-2 rounded-xl bg-[#F7F3EB] border-2 border-[#E6DFD2] font-display text-xs font-extrabold text-[#3D352E] cursor-pointer">
          {showAllDays ? "Tampilkan lebih sedikit" : `Lihat ${days.length - 5} hari lainnya`}
        </button>
      )}
    </div>
  );

  return (
    <MotionConfig reducedMotion="user">
      <div className="space-y-3 min-w-0">
        {/* Periode + jenis, satu baris di desktop */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 justify-between">
          <div role="tablist" aria-label="Periode" className="grid grid-cols-4 gap-1 p-1 rounded-2xl bg-[#F7F3EB] border-2 border-[#E6DFD2]">
            {PERIODS.map((p) => (
              <button
                key={p.id}
                type="button"
                role="tab"
                aria-selected={period === p.id}
                onClick={() => {
                  soundEffects.tactileClick();
                  setPeriod(p.id);
                  setShowAllDays(false);
                }}
                className={cn("px-3 py-1.5 rounded-xl font-display text-xs font-extrabold cursor-pointer whitespace-nowrap", period === p.id ? "bg-[#38B6FF] text-white border-b-[3px] border-b-[#1E88E5]" : "text-[#5E544B] hover:bg-white")}
              >
                {p.label}
              </button>
            ))}
          </div>
          <div aria-label="Jenis catatan" className="flex gap-1 overflow-x-auto [scrollbar-width:none]">
            {KINDS.map((k) => (
              <button
                key={k.id}
                type="button"
                aria-pressed={kind === k.id}
                onClick={() => {
                  soundEffects.tactileClick();
                  setKind(k.id);
                }}
                className={cn("shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border-2 font-display text-[11px] font-extrabold cursor-pointer", kind === k.id ? "bg-white border-[#3D352E] text-[#3D352E]" : "bg-transparent border-transparent text-[#7A6E65] hover:bg-[#F7F3EB]")}
              >
                <span className={cn("w-2 h-2 rounded-full", k.dot)} />
                {k.label}
              </button>
            ))}
          </div>
        </div>

        {period !== "calendar" && <PeriodBar out={out} inc={inc} limit={limit} limitLabel={limitLabel} />}

        {period === "month" && out > 0 && (
          <div className="space-y-1">
            <div className="flex h-2.5 rounded-full overflow-hidden border border-[#EFE8DA]" role="img" aria-label={`Kebutuhan ${Math.round((needs / out) * 100)} persen, jajan ${Math.round((wants / out) * 100)} persen`}>
              <div className="bg-[#58CC02]" style={{ width: `${(needs / out) * 100}%` }} />
              <div className="bg-[#FF9F43]" style={{ width: `${(wants / out) * 100}%` }} />
            </div>
            <p className="flex flex-wrap gap-x-3 text-[11px] font-bold text-[#7A6E65]">
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-[#58CC02]" /> Kebutuhan {formatRupiah(needs)}
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-[#FF9F43]" /> Jajan {formatRupiah(wants)}
              </span>
            </p>
          </div>
        )}

        {odd.length > 0 && period !== "calendar" && (
          <p className="flex items-center gap-2 rounded-xl bg-[#FFF8DC] border-2 border-[#FDE08D] px-3 py-2 text-[11px] font-bold text-[#6B4A00]">
            <span className="px-1.5 py-px rounded-md bg-[#FFC800] text-[#4A3500] text-[9px] font-extrabold uppercase">Cek</span>
            {odd.length} catatan bernominal janggal. Mungkin salah ketik; tanyakan ke anak.
          </p>
        )}

        {period === "calendar" ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
            <div className="rounded-2xl bg-[#FBF8F2] border-2 border-[#EFE8DA] p-3 space-y-2">
              <div className="flex items-center justify-between">
                <button type="button" aria-label="Bulan sebelumnya" onClick={() => shiftMonth(-1)} className="w-8 h-8 rounded-xl bg-white border-2 border-[#E6DFD2] grid place-items-center cursor-pointer">
                  <GlyphInline name="chevron_left" className="w-4 h-4" />
                </button>
                <p className="font-display text-sm font-extrabold text-[#3D352E] capitalize">{parseLocalDate(`${calMonth}-01`).toLocaleDateString("id-ID", { month: "long", year: "numeric" })}</p>
                <button type="button" aria-label="Bulan berikutnya" onClick={() => shiftMonth(1)} className="w-8 h-8 rounded-xl bg-white border-2 border-[#E6DFD2] grid place-items-center cursor-pointer">
                  <GlyphInline name="chevron_right" className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-display font-extrabold text-[#A39A90]">
                {["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"].map((d) => (
                  <span key={d}>{d}</span>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1">
                {calCells.map((c, k) =>
                  !c ? (
                    <span key={`e${k}`} />
                  ) : (
                    <button
                      key={c.date}
                      type="button"
                      onClick={() => {
                        soundEffects.tactileClick();
                        setCalDate(c.date);
                      }}
                      className={cn(
                        "aspect-square rounded-lg flex flex-col items-center justify-center cursor-pointer border-2 transition-transform",
                        c.status === "warn" ? "bg-[#FFEAE6] border-[#FFCDC6]" : c.status === "safe" || c.status === "zero" ? "bg-[#EFFBE6] border-[#D5F2BF]" : c.status === "freeze" ? "bg-[#E3F4FF] border-[#BCE3FF]" : "bg-white border-[#EFE8DA]",
                        c.date === calDate && "ring-2 ring-[#38B6FF] -translate-y-0.5",
                        c.date === today && "font-black"
                      )}
                    >
                      <span className="font-display text-[11px] font-extrabold text-[#3D352E] leading-none">{c.day}</span>
                      {c.n > 0 && <span className="text-[8px] font-bold tabular-nums text-[#7A6E65] leading-tight">{formatCompactRupiah(c.out, { withPrefix: false })}</span>}
                    </button>
                  )
                )}
              </div>
              <p className="flex flex-wrap gap-x-3 gap-y-1 text-[10px] font-bold text-[#7A6E65]">
                <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-sm bg-[#C9EFAE]" /> Aman</span>
                <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-sm bg-[#FFCDC6]" /> Lewat batas</span>
                <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-sm bg-[#BCE3FF]" /> Libur streak</span>
              </p>
            </div>
            <div className="space-y-2 min-w-0">
              <PeriodBar out={out} inc={inc} limit={dssl} limitLabel="batas aman" />
              {list}
            </div>
          </div>
        ) : (
          list
        )}

        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] font-bold text-[#A39A90]">
          <span className="inline-flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-[#58CC02]" /> Kebutuhan</span>
          <span className="inline-flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-[#FF9F43]" /> Jajan</span>
          <span>Ketuk catatan bertanda “barang” untuk melihat rinciannya.</span>
        </p>
      </div>
    </MotionConfig>
  );
}

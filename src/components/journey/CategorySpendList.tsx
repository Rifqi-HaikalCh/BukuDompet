"use client";

/**
 * Pengeluaran per Kategori (V6.0) — dipakai Buku Jurnal (pengguna kas) dan Pemantauan (Supervisor).
 * Setiap baris bisa dibuka untuk melihat rincian barang, dan dibandingkan dengan BATAS WAJAR yang dihitung
 * otomatis dari seluruh uang bulanan (lihat `fairCategoryLimits`): batang berwarna = terpakai, garis putus-putus
 * = batas wajar.
 */
import React, { useMemo, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { CategoryBadge } from "@/components/ui/CategoryCombobox";
import { GlyphInline } from "@/components/illustrations/GlyphIcons";
import { formatRupiah } from "@/components/ui/CozyPrimitives";
import { useBukuDompetStore } from "@/store/useBukuDompetStore";
import { useUserCategories } from "@/lib/use-categories";
import { useFinanceContext } from "@/lib/use-finance";
import { categoryItems, fairCategoryLimits, fairStatus, topSpendCategories, type CategorySpend, type FairStatus } from "@/lib/finance/insights";
import type { FinTx } from "@/lib/finance/types";
import { soundEffects } from "@/lib/sound-effects";
import { cn, formatCompactRupiah } from "@/lib/utils";

const STATUS: Record<FairStatus, { label: string; cls: string; bar: string }> = {
  none: { label: "", cls: "", bar: "" },
  ok: { label: "Wajar", cls: "bg-[#EFFBE6] text-[#2E6F00] border-[#C3EFA4]", bar: "" },
  near: { label: "Mendekati batas", cls: "bg-[#FFFBEB] text-[#8A6A00] border-[#FDE08D]", bar: "#FF9600" },
  over: { label: "Lewat batas wajar", cls: "bg-[#FFF2F0] text-[#B0321F] border-[#FFCDC6]", bar: "#FF4B4B" },
};

const MEDAL = ["#FFC800", "#C9D3DD", "#E8A87C"];

export interface CategoryRange {
  userId: string;
  start: string;
  end: string;
}

/** Data bersama: daftar kategori terurut + batas wajar masing-masing. */
export function useCategorySpend(userId: string, start: string, end: string, limit = 50) {
  const txs = useBukuDompetStore((s) => s.transactions) as unknown as FinTx[];
  const ctx = useFinanceContext(userId);
  const cats = useUserCategories(userId);
  const data = useMemo(() => topSpendCategories(txs, { userId, start, end, limit }), [txs, userId, start, end, limit]);
  const pool = ctx ? Math.max(0, ctx.budget.monthlyBudget - ctx.budget.mandatorySavingsTarget) : 0;
  const fair = useMemo(() => {
    const names = new Map<string, boolean>();
    for (const c of cats.expense) names.set(c.name, c.group === "need");
    for (const c of data.items) if (!names.has(c.category)) names.set(c.category, c.need);
    return fairCategoryLimits({ categories: [...names].map(([name, need]) => ({ name, need })), pool, wallets: ctx?.wallets ?? [] });
  }, [cats.expense, data.items, pool, ctx?.wallets]);
  const meta = (n: string) => cats.expense.find((c) => c.name === n) ?? cats.hiddenExpense.find((c) => c.name === n);
  return { txs, data, fair, pool, meta };
}

export function CategorySpendRow({
  c,
  fair,
  color,
  icon,
  rank,
  range,
  txs,
  defaultOpen = false,
}: {
  c: CategorySpend;
  fair?: number;
  color: string;
  icon?: string;
  /** 0 = juara 1 (diberi medali). */
  rank?: number;
  range: CategoryRange;
  txs: readonly FinTx[];
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const [all, setAll] = useState(false);
  const st = fairStatus(c.total, fair);
  const s = STATUS[st];
  const scale = Math.max(c.total, fair ?? 0, 1);
  const usedPct = Math.min(100, (c.total / scale) * 100);
  const fairPct = fair ? Math.min(100, (fair / scale) * 100) : 0;
  const items = useMemo(() => (open ? categoryItems(txs, { ...range, category: c.category }) : []), [open, txs, range, c.category]);
  const shown = all ? items : items.slice(0, 6);
  const left = fair ? fair - c.total : 0;

  return (
    <motion.li layout className={cn("rounded-2xl bg-white border-2 overflow-hidden", rank === 0 ? "border-[#FFC800] shadow-[0_3px_0_#FDE08D]" : st === "over" ? "border-[#FFCDC6]" : "border-[#EFE8DA]")}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => {
          soundEffects.tactileClick();
          setOpen((o) => !o);
        }}
        className="w-full p-2.5 text-left cursor-pointer focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-[#38B6FF] rounded-2xl"
      >
        <div className="flex items-center gap-2.5">
          {rank !== undefined && (
            <span className="shrink-0 w-6 h-6 rounded-full grid place-items-center font-display text-[11px] font-extrabold text-[#3D352E] border-2 border-white" style={{ background: MEDAL[rank] ?? "#F7F3EB" }}>
              {rank + 1}
            </span>
          )}
          <motion.span
            className="shrink-0 w-9 h-9 rounded-xl grid place-items-center border-2"
            style={{ background: `${color}1A`, borderColor: `${color}55` }}
            animate={open || rank === 0 ? { y: [0, -3, 0], rotate: [0, -6, 6, 0] } : { y: 0, rotate: 0 }}
            transition={open || rank === 0 ? { duration: 2.2, repeat: Infinity, ease: "easeInOut" } : { duration: 0.2 }}
          >
            <CategoryBadge name={c.category} color={color} icon={icon} size={22} />
          </motion.span>
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-2">
              <span className="truncate font-display text-sm font-extrabold text-[#3D352E]">{c.category}</span>
              <span className="shrink-0 font-display text-sm font-extrabold tabular-nums text-[#3D352E]">{formatRupiah(c.total)}</span>
            </div>
            <div className="relative mt-1 h-2.5 rounded-full bg-[#F7F3EB] overflow-visible">
              <motion.div
                className="h-full rounded-full"
                style={{ background: s.bar || color }}
                initial={{ width: 0 }}
                animate={{ width: `${Math.max(4, usedPct)}%` }}
                transition={{ duration: 0.8, delay: 0.1 + Math.min(rank ?? 0, 6) * 0.08, ease: "easeOut" }}
              />
              {fair ? (
                <span aria-hidden className="absolute -top-1 -bottom-1 w-0 border-l-2 border-dashed border-[#3D352E]/60" style={{ left: `${fairPct}%` }} />
              ) : null}
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] font-bold text-[#7A6E65]">
              <span className="tabular-nums">
                {c.share}% • {c.count} catatan
              </span>
              {fair ? <span className="tabular-nums">batas wajar {formatCompactRupiah(fair)}</span> : null}
              {st !== "none" && <span className={cn("px-1.5 rounded-md border", s.cls)}>{s.label}</span>}
              <span className={cn("px-1.5 rounded-md", c.need ? "bg-[#EEF8FF] text-[#1E88E5]" : "bg-[#FFF3EE] text-[#C2571A]")}>{c.need ? "kebutuhan" : "keinginan"}</span>
              {c.grantFunded > 0 && <span className="px-1.5 rounded-md bg-[#F4EEFF] text-[#5B2A86] tabular-nums">dana darurat {formatCompactRupiah(c.grantFunded)}</span>}
            </div>
          </div>
          <motion.span animate={{ rotate: open ? 180 : 0 }} className="shrink-0 w-6 h-6 rounded-lg bg-[#F7F3EB] grid place-items-center">
            <GlyphInline name="chevron_down" className="w-3.5 h-3.5" />
          </motion.span>
        </div>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div key="d" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22 }} className="overflow-hidden">
            <div className="px-2.5 pb-2.5 space-y-2">
              {fair ? (
                <p className={cn("rounded-xl border px-2.5 py-1.5 text-[11px] font-bold leading-relaxed", st === "over" ? "bg-[#FFF2F0] border-[#FFCDC6] text-[#8F2A1B]" : st === "near" ? "bg-[#FFFBEB] border-[#FDE08D] text-[#6B4A00]" : "bg-[#EFFBE6] border-[#C3EFA4] text-[#2E6F00]")}>
                  {left >= 0 ? `Masih wajar: sisa ${formatRupiah(left)} dari batas ${formatRupiah(fair)} bulan ini.` : `Lewat ${formatRupiah(-left)} dari batas wajar ${formatRupiah(fair)}. Coba kurangi atau geser dari kategori lain.`}
                </p>
              ) : null}
              <ul className="rounded-xl bg-[#FFFDF9] border border-[#EFE8DA] divide-y divide-[#EFE8DA]">
                {shown.map((it, k) => (
                  <motion.li key={it.name} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: k * 0.03 }} className="flex items-center gap-2 px-2.5 py-1.5 text-xs">
                    <span className="min-w-0 flex-1 truncate font-bold text-[#3D352E]">{it.name}</span>
                    <span className="shrink-0 text-[10px] font-bold text-[#7A6E65] tabular-nums">
                      {it.qty}x{it.receipts > 1 ? ` • ${it.receipts} struk` : ""}
                    </span>
                    <span className="shrink-0 w-24 text-right font-display font-extrabold tabular-nums text-[#3D352E]">{formatRupiah(it.total)}</span>
                  </motion.li>
                ))}
                {items.length === 0 && <li className="px-2.5 py-2 text-[11px] font-bold text-[#7A6E65]">Belum ada rincian barang.</li>}
              </ul>
              {items.length > 6 && (
                <button type="button" onClick={() => setAll((v) => !v)} className="text-[11px] font-display font-extrabold text-[#1E88E5] cursor-pointer">
                  {all ? "Tampilkan lebih sedikit" : `Lihat ${items.length - 6} barang lagi`}
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.li>
  );
}

/** Daftar lengkap untuk Buku Jurnal: semua kategori, bisa dibuka satu per satu. */
export function CategorySpendList({ userId, start, end, owner = "kamu" }: { userId: string; start: string; end: string; owner?: string }) {
  const { txs, data, fair, pool, meta } = useCategorySpend(userId, start, end);
  const range = useMemo(() => ({ userId, start, end }), [userId, start, end]);
  const [all, setAll] = useState(false);
  const over = data.items.filter((c) => fairStatus(c.total, fair[c.category]) === "over");
  const shown = all ? data.items : data.items.slice(0, 6);
  if (data.items.length === 0) {
    return <p className="rounded-2xl bg-[#F7F3EB] border-2 border-dashed border-[#D4C9B4] p-4 text-center text-xs font-bold text-[#7A6E65]">Belum ada pengeluaran di siklus ini.</p>;
  }
  return (
    <MotionConfig reducedMotion="user">
      <div className="space-y-2.5 min-w-0">
        <p className="text-[11px] font-bold text-[#7A6E65] leading-relaxed">
          Batas wajar dihitung otomatis dari uang bulanan yang boleh dipakai ({formatRupiah(pool)}): alokasi dompet dibagi ke kategorinya, sisanya mengikuti pola belanja umum. Ketuk kategori untuk melihat barang-barangnya.
        </p>
        {over.length > 0 && (
          <p className="rounded-xl bg-[#FFF2F0] border-2 border-[#FFCDC6] px-3 py-2 text-xs font-bold text-[#8F2A1B]">
            {over.length} kategori {owner} sudah lewat batas wajar: {over.map((c) => c.category).join(", ")}.
          </p>
        )}
        <ol className="space-y-2">
          {shown.map((c) => {
            const m = meta(c.category);
            return <CategorySpendRow key={c.category} c={c} fair={fair[c.category]} color={m?.color ?? "#7A6E65"} icon={m?.icon} range={range} txs={txs} />;
          })}
        </ol>
        {data.items.length > 6 && (
          <button type="button" onClick={() => setAll((v) => !v)} aria-expanded={all} className="text-xs font-display font-extrabold text-[#1E88E5] cursor-pointer">
            {all ? "Tampilkan 6 teratas" : `Lihat ${data.items.length - 6} kategori lagi`}
          </button>
        )}
      </div>
    </MotionConfig>
  );
}

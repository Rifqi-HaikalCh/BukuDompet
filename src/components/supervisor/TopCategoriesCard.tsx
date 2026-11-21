"use client";

/**
 * "Kategori Terboros Bulan Ini" (V5.9, Supervisor): daftar kategori dengan pengeluaran terbesar dalam siklus
 * berjalan. V6.0: tiap kategori bisa dibuka untuk melihat barangnya dan dibandingkan dengan batas wajar
 * (dihitung otomatis dari uang bulanan). Batang tumbuh bergantian, Kak Lumi memegang kaca pembesar dan membacakan temuan utamanya, sehingga
 * orang tua langsung tahu ke mana uang anak paling banyak pergi.
 */
import React, { useMemo, useState } from "react";
import { MotionConfig, motion } from "framer-motion";
import { GuideCharacter } from "@/components/schoolchild/GuideBuddy";
import { formatRupiah } from "@/components/ui/CozyPrimitives";
import { useFinanceContext } from "@/lib/use-finance";
import { fairStatus } from "@/lib/finance/insights";
import { CategorySpendRow, useCategorySpend } from "@/components/journey/CategorySpendList";
import { localDateStr } from "@/lib/dates";
import { cn } from "@/lib/utils";

function Magnifier() {
  return (
    <motion.svg viewBox="0 0 40 40" className="absolute -right-1 bottom-0 w-9 h-9" aria-hidden animate={{ rotate: [0, -12, 8, 0], x: [0, -3, 2, 0] }} transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}>
      <circle cx="16" cy="16" r="10" fill="#EEF8FF" stroke="#3D352E" strokeWidth="3" />
      <motion.circle cx="13" cy="13" r="3" fill="#fff" animate={{ opacity: [0.4, 1, 0.4] }} transition={{ duration: 1.6, repeat: Infinity }} />
      <path d="M23.5 23.5 L34 34" stroke="#3D352E" strokeWidth="5" strokeLinecap="round" />
    </motion.svg>
  );
}

export function TopCategoriesCard({ userId, name }: { userId: string; name: string }) {
  const ctx = useFinanceContext(userId);
  const [showAll, setShowAll] = useState(false);

  const today = localDateStr();
  const start = ctx?.cycle.start ?? `${today.slice(0, 7)}-01`;
  const lastDay = new Date(Number(today.slice(0, 4)), Number(today.slice(5, 7)), 0).getDate();
  const end = ctx?.cycle.end ?? `${today.slice(0, 7)}-${String(lastDay).padStart(2, "0")}`;
  const { txs, data: full, fair, meta } = useCategorySpend(userId, start, end, 8);
  const data = full;
  const range = useMemo(() => ({ userId, start, end }), [userId, start, end]);
  const overCount = data.items.filter((c) => fairStatus(c.total, fair[c.category]) === "over").length;
  const shown = showAll ? data.items : data.items.slice(0, 5);
  const top = data.items[0];
  const wantShare = data.total > 0 ? Math.round((data.items.filter((c) => !c.need).reduce((s, c) => s + c.total, 0) / data.total) * 100) : 0;
  const grantTotal = data.items.reduce((s, c) => s + c.grantFunded, 0);

  const line = !top
    ? `${name} belum mencatat pengeluaran di siklus ini. Nanti aku tunjukkan ke mana uangnya pergi.`
    : top.share >= 50
    ? `Separuh lebih uang ${name} dipakai untuk ${top.category} (${top.share}%). Mungkin perlu diobrolkan bersama.`
    : `Paling banyak untuk ${top.category}: ${formatRupiah(top.total)} (${top.share}%).${overCount > 0 ? ` ${overCount} kategori lewat batas wajar.` : ""} Ketuk kategori untuk melihat barangnya.`;

  return (
    <MotionConfig reducedMotion="user">
      <section data-tour="sup-top-categories" aria-label="Kategori pengeluaran terbesar" className="rounded-3xl border-2 border-b-[5px] border-[#FDE08D] border-b-[#F4C84A] bg-gradient-to-br from-[#FFFBEB] to-white p-3 sm:p-5 space-y-4 min-w-0">
        <div className="flex items-start gap-3">
          <div className="relative w-20 h-20 shrink-0">
            <GuideCharacter expr={top ? (top.share >= 50 ? "ask" : "think") : "sleepy"} talking={Boolean(top)} className="w-full h-full" />
            {top && <Magnifier />}
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#3D352E] leading-snug">Kategori Terboros Bulan Ini</h2>
            <p className="text-[11px] font-bold text-[#7A6E65]">
              Siklus {start.slice(8)}/{start.slice(5, 7)} – {end.slice(8)}/{end.slice(5, 7)} • total {formatRupiah(data.total)}
            </p>
            <motion.p key={line} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} className="mt-2 relative rounded-2xl rounded-tl-sm bg-white border-2 border-[#E6DFD2] px-3 py-2 text-xs font-bold text-[#3D352E] leading-relaxed">
              {line}
            </motion.p>
          </div>
        </div>

        {top && (
          <>
            <ol className="space-y-2">
              {shown.map((c, i) => {
                const m = meta(c.category);
                return <CategorySpendRow key={c.category} c={c} rank={i} fair={fair[c.category]} color={m?.color ?? "#7A6E65"} icon={m?.icon} range={range} txs={txs} />;
              })}
            </ol>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5 text-[11px] font-display font-extrabold">
                <span className={cn("px-2 py-1 rounded-lg border", wantShare >= 50 ? "bg-[#FFF2F0] border-[#FFCDC6] text-[#B0321F]" : "bg-[#EFFBE6] border-[#C3EFA4] text-[#2E6F00]")}>
                  Keinginan {wantShare}%
                </span>
                {grantTotal > 0 && <span className="px-2 py-1 rounded-lg border bg-[#F4EEFF] border-[#E3CCFF] text-[#5B2A86]">Dari dana darurat {formatRupiah(grantTotal)}</span>}
              </div>
              {data.items.length > 5 && (
                <button type="button" onClick={() => setShowAll((v) => !v)} aria-expanded={showAll} className="text-xs font-display font-extrabold text-[#1E88E5] cursor-pointer">
                  {showAll ? "Tampilkan 5 teratas" : `Lihat ${data.items.length - 5} kategori lagi`}
                </button>
              )}
            </div>
            {data.others > 0 && (
              <p className="text-[11px] font-bold text-[#7A6E65]">
                +{data.others} kategori kecil lainnya, total {formatRupiah(data.othersTotal)}.
              </p>
            )}
          </>
        )}
      </section>
    </MotionConfig>
  );
}

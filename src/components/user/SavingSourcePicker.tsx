"use client";

/**
 * Pilihan asal dana setoran celengan (V5.9, pengguna kas). Setiap kartu menampilkan nominal yang masih bisa
 * diambil; sumber yang kosong/terkunci tetap terlihat tapi tidak bisa dipilih, lengkap dengan alasannya.
 * V6.0: ilustrasi alur dana (asal → koin → celengan) dan pilihan "sebagian" / "seluruh sisa" dompet.
 */
import React, { useEffect, useMemo } from "react";
import { motion } from "framer-motion";
import { GlyphInline } from "@/components/illustrations/GlyphIcons";
import { formatRupiah } from "@/components/ui/CozyPrimitives";
import { useBukuDompetStore } from "@/store/useBukuDompetStore";
import { useFinanceStore } from "@/store/useFinanceStore";
import { SAVING_QUOTA_SOURCE, type SavingSource } from "@/lib/finance/savings";
import { soundEffects } from "@/lib/sound-effects";
import { cn } from "@/lib/utils";

export function useSavingSources(userId: string): SavingSource[] {
  const txs = useBukuDompetStore((s) => s.transactions);
  const wallets = useFinanceStore((s) => s.subWallets);
  const configs = useFinanceStore((s) => s.budgetConfigs);
  const sourcesFor = useFinanceStore((s) => s.savingSourcesFor);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => sourcesFor(userId), [sourcesFor, userId, txs, wallets, configs]);
}

/**
 * Ilustrasi alur dana (V6.0): asal uang (dompet / jatah tabungan) → koin beterbangan → celengan.
 * Membuat "uangnya dari mana" langsung terlihat, bukan sekadar daftar pilihan.
 */
function SourceFlow({ source, goalName, amount }: { source?: SavingSource; goalName?: string; amount: number }) {
  const quota = source?.id === SAVING_QUOTA_SOURCE;
  return (
    <div className="relative rounded-2xl border-2 border-[#FDE08D] bg-gradient-to-r from-[#FFF8E1] via-white to-[#FFF0F3] px-3 py-2.5 overflow-hidden">
      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2">
        {/* asal */}
        <motion.div key={source?.id ?? "none"} initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="flex flex-col items-center text-center min-w-0">
          <motion.span
            className={cn("w-12 h-12 rounded-2xl grid place-items-center border-2 border-[#3D352E]", quota ? "bg-[#FFD9E0]" : "bg-[#BCE3FF]")}
            animate={{ rotate: [0, -6, 0], y: [0, -2, 0] }}
            transition={{ duration: 1.8, repeat: Infinity }}
          >
            <GlyphInline name={quota ? "calendar" : "money_bag"} className="w-6 h-6" />
          </motion.span>
          <span className="mt-1 text-[10px] font-display font-extrabold text-[#3D352E] truncate max-w-full">{source?.label ?? "Pilih asal uang"}</span>
          {source && <span className="text-[9px] font-bold tabular-nums text-[#7A6E65]">sisa {formatRupiah(Math.max(0, source.available - amount))}</span>}
        </motion.div>
        {/* koin mengalir */}
        <div className="relative w-20 sm:w-28 h-10" aria-hidden>
          <svg viewBox="0 0 100 40" className="absolute inset-0 w-full h-full" preserveAspectRatio="none">
            <path d="M2 30 Q50 -6 98 30" fill="none" stroke="#E0B84A" strokeWidth="2.5" strokeDasharray="5 5" />
          </svg>
          {source &&
            [0, 1, 2].map((k) => (
              <motion.span
                key={k}
                className="absolute w-4 h-4 -ml-2 -mt-2 rounded-full bg-[#FFC800] border-2 border-[#3D352E]"
                initial={{ left: "2%", top: "75%", opacity: 0 }}
                animate={{ left: ["2%", "50%", "98%"], top: ["75%", "10%", "75%"], opacity: [0, 1, 0] }}
                transition={{ duration: 1.6, repeat: Infinity, delay: k * 0.5, ease: "easeInOut" }}
              />
            ))}
          {amount > 0 && <span className="absolute left-1/2 -translate-x-1/2 bottom-0 px-1.5 rounded-md bg-white border border-[#FDE08D] text-[9px] font-display font-extrabold tabular-nums text-[#4A3500] whitespace-nowrap">{formatRupiah(amount)}</span>}
        </div>
        {/* tujuan */}
        <div className="flex flex-col items-center text-center min-w-0">
          <motion.span className="w-12 h-12 rounded-2xl grid place-items-center border-2 border-[#3D352E] bg-[#FFE3EA]" animate={amount > 0 ? { scale: [1, 1.08, 1] } : undefined} transition={{ duration: 1.6, repeat: Infinity }}>
            <GlyphInline name="piggy" className="w-6 h-6" />
          </motion.span>
          <span className="mt-1 text-[10px] font-display font-extrabold text-[#3D352E] truncate max-w-full">{goalName ?? "Celengan"}</span>
        </div>
      </div>
    </div>
  );
}

export function SavingSourcePicker({
  userId,
  value,
  onChange,
  amount = 0,
  goalName,
  onUseAll,
}: {
  userId: string;
  value: string | null;
  onChange: (id: string) => void;
  /** Nominal yang sedang diketik: sumber yang kurang ditandai. */
  amount?: number;
  /** V6.0: nama celengan tujuan (untuk ilustrasi alur dana). */
  goalName?: string;
  /** V6.0: "Ambil seluruh sisa" — isi nominal dengan semua sisa dompet/jatah terpilih. */
  onUseAll?: (n: number) => void;
}) {
  const sources = useSavingSources(userId);
  const picked = sources.find((s) => s.id === value);
  // Pilih otomatis sumber pertama yang punya dana.
  useEffect(() => {
    if (value && sources.some((s) => s.id === value)) return;
    const first = sources.find((s) => !s.disabledReason && s.available > 0);
    if (first) onChange(first.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sources.length]);

  return (
    <div className="space-y-2" data-tour="saving-source">
    <SourceFlow source={picked} goalName={goalName} amount={amount} />
    {picked && onUseAll && picked.available > 0 && (
      <div className="grid grid-cols-2 gap-1.5" role="group" aria-label="Berapa yang diambil">
        <button
          type="button"
          aria-pressed={amount > 0 && amount < picked.available}
          onClick={() => (document.getElementById("deposit-amount") ?? document.getElementById("tx-quick-amount"))?.focus()}
          className={cn("px-2 py-1.5 rounded-xl border-2 text-[11px] font-display font-extrabold cursor-pointer", amount > 0 && amount < picked.available ? "bg-white border-[#FFC800] text-[#4A3500]" : "bg-[#F7F3EB] border-[#E6DFD2] text-[#7A6E65]")}
        >
          Sebagian dari {picked.id === SAVING_QUOTA_SOURCE ? "jatah" : "dompet"}
        </button>
        <button
          type="button"
          aria-pressed={amount === picked.available}
          onClick={() => {
            soundEffects.coinChime();
            onUseAll(picked.available);
          }}
          className={cn("px-2 py-1.5 rounded-xl border-2 text-[11px] font-display font-extrabold tabular-nums cursor-pointer", amount === picked.available ? "bg-white border-[#FFC800] text-[#4A3500]" : "bg-[#F7F3EB] border-[#E6DFD2] text-[#7A6E65]")}
        >
          Seluruh sisa ({formatRupiah(picked.available)})
        </button>
      </div>
    )}
    <div role="radiogroup" aria-label="Asal dana tabungan" className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
      {sources.map((s, i) => {
        const on = value === s.id;
        const off = Boolean(s.disabledReason);
        const short = !off && amount > 0 && amount > s.available;
        return (
          <motion.button
            key={s.id}
            type="button"
            role="radio"
            aria-checked={on}
            disabled={off}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.04 }}
            onClick={() => {
              soundEffects.tactileClick();
              onChange(s.id);
            }}
            title={s.disabledReason ?? s.hint}
            className={cn(
              "flex items-center gap-2 rounded-2xl border-2 px-2.5 py-2 text-left cursor-pointer min-w-0",
              on ? "bg-[#FFFBEB] border-[#FFC800] border-b-[3px]" : "bg-white border-[#E6DFD2] hover:border-[#FDE08D]",
              off && "opacity-50 cursor-not-allowed hover:border-[#E6DFD2]"
            )}
          >
            <span className={cn("shrink-0 w-8 h-8 rounded-xl grid place-items-center border-2", s.id === SAVING_QUOTA_SOURCE ? "bg-[#FFF3EE] border-[#FFD9D0]" : "bg-[#F4EEFF] border-[#E3CCFF]")}>
              <GlyphInline name={s.id === SAVING_QUOTA_SOURCE ? "piggy" : "money_bag"} className="w-4 h-4" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-display text-xs font-extrabold text-[#3D352E]">{s.label}</span>
              <span className={cn("block truncate text-[10px] font-bold tabular-nums", short ? "text-[#C83E2B]" : "text-[#7A6E65]")}>
                {off ? s.disabledReason : `tersedia ${formatRupiah(s.available)}`}
              </span>
            </span>
            {on && <GlyphInline name="check_circle" className="w-4 h-4 text-[#46A302] shrink-0" />}
          </motion.button>
        );
      })}
    </div>
    </div>
  );
}

"use client";

/**
 * Pilihan asal dana setoran celengan (V5.9, pengguna kas). Setiap kartu menampilkan nominal yang masih bisa
 * diambil; sumber yang kosong/terkunci tetap terlihat tapi tidak bisa dipilih, lengkap dengan alasannya.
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

export function SavingSourcePicker({
  userId,
  value,
  onChange,
  amount = 0,
}: {
  userId: string;
  value: string | null;
  onChange: (id: string) => void;
  /** Nominal yang sedang diketik: sumber yang kurang ditandai. */
  amount?: number;
}) {
  const sources = useSavingSources(userId);
  // Pilih otomatis sumber pertama yang punya dana.
  useEffect(() => {
    if (value && sources.some((s) => s.id === value)) return;
    const first = sources.find((s) => !s.disabledReason && s.available > 0);
    if (first) onChange(first.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sources.length]);

  return (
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
  );
}

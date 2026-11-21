"use client";

/**
 * Rak Celengan (V6.0): setiap celengan impian berdiri di rak kayu. Membuat celengan baru = satu celengan baru
 * muncul di rak (dengan animasi jatuh-memantul). Ketuk celengan untuk melihat dan mengisinya.
 *
 * Tata letak: 2 kolom di ponsel kecil, 3 di ponsel lebar, 4 di desktop. Papan rak digambar per sel sehingga
 * tersambung menjadi satu rak utuh per baris; sel pengisi melengkapi baris terakhir.
 */
import React from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { PiggyCharacter } from "@/components/wallet/CharacterSkins";
import { GlyphInline } from "@/components/illustrations/GlyphIcons";
import { formatRupiah } from "@/components/ui/CozyPrimitives";
import { normalizeSkin } from "@/lib/skins";
import { soundEffects } from "@/lib/sound-effects";
import { cn, formatCompactRupiah } from "@/lib/utils";
import type { SavingsGoal } from "@/lib/family-types";

function Plank() {
  return (
    <span aria-hidden className="absolute left-0 right-0 bottom-0 h-4" style={{ background: "linear-gradient(180deg,#D9A066 0%,#B97C45 70%,#9C6535 100%)", boxShadow: "0 4px 0 #7A4E2A" }}>
      <span className="absolute inset-x-0 top-1 h-px bg-white/25" />
    </span>
  );
}

export function PiggyShelf({
  goals,
  selectedId,
  max,
  onSelect,
  onAdd,
}: {
  goals: SavingsGoal[];
  selectedId: string | null;
  max: number;
  onSelect: (id: string) => void;
  onAdd: () => void;
}) {
  const canAdd = goals.length < max;
  const cells = goals.length + (canAdd ? 1 : 0);
  // sel pengisi supaya papan rak baris terakhir tetap utuh (2 / 3 / 4 kolom)
  const fill = (cols: number) => (cols - (cells % cols)) % cols;
  const fillers = [0, 1, 2].map((i) => cn(i < fill(2) ? "block" : "hidden", i < fill(3) ? "min-[420px]:block" : "min-[420px]:hidden", i < fill(4) ? "sm:block" : "sm:hidden"));

  return (
    <MotionConfig reducedMotion="user">
      <section
        data-tour="piggy-shelf"
        aria-label="Rak celengan impian"
        className="relative rounded-3xl border-2 border-[#E6C9A8] border-b-[5px] border-b-[#C9A27A] p-3 sm:p-4 overflow-hidden"
        style={{ background: "radial-gradient(circle at 15% 10%, #FFF6E3 0, transparent 40%), repeating-linear-gradient(90deg, #FDF1DD 0 22px, #FBEBD2 22px 44px)" }}
      >
        {/* dekorasi dinding */}
        <motion.span aria-hidden className="absolute right-5 top-3 text-[#FFC800]" animate={{ rotate: [0, 15, 0], scale: [1, 1.15, 1] }} transition={{ duration: 2.6, repeat: Infinity }}>
          <GlyphInline name="star" className="w-5 h-5" />
        </motion.span>
        <motion.span aria-hidden className="absolute right-14 top-7 w-2 h-2 rounded-full bg-[#FF9EB5]" animate={{ y: [0, -6, 0], opacity: [0.4, 1, 0.4] }} transition={{ duration: 2, repeat: Infinity }} />

        <div className="relative flex items-center justify-between gap-2 mb-2">
          <div className="min-w-0">
            <h3 className="font-display text-base sm:text-lg font-extrabold text-[#5C3A1E] leading-snug">Rak Celengan Impian</h3>
            <p className="text-[11px] font-bold text-[#8A6A4A]">Ketuk celengan untuk melihat dan mengisinya.</p>
          </div>
          <span className="shrink-0 px-2 py-1 rounded-lg bg-white/80 border border-[#E6C9A8] text-[11px] font-display font-extrabold tabular-nums text-[#5C3A1E]">
            {goals.length}/{max}
          </span>
        </div>

        <ul className="relative grid grid-cols-2 min-[420px]:grid-cols-3 sm:grid-cols-4 gap-x-0 gap-y-5">
          <AnimatePresence initial={false}>
            {goals.map((g, i) => {
              const pct = Math.min(100, Math.round((g.savedAmount / Math.max(1, g.targetAmount)) * 100));
              const done = pct >= 100;
              const on = g.id === selectedId;
              const skin = normalizeSkin("piggy", g.skin);
              return (
                <motion.li key={g.id} layout initial={{ opacity: 0, y: -60 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.6 }} transition={{ type: "spring", stiffness: 260, damping: 14, delay: Math.min(i, 8) * 0.04 }} className="relative pb-4 px-1.5">
                  <Plank />
                  <button
                    type="button"
                    aria-pressed={on}
                    aria-label={`${g.name}: ${pct} persen, ${formatRupiah(g.savedAmount)} dari ${formatRupiah(g.targetAmount)}`}
                    onClick={() => {
                      soundEffects.tactileClick();
                      onSelect(g.id);
                    }}
                    className="relative w-full flex flex-col items-center cursor-pointer group focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-[#38B6FF] rounded-2xl"
                  >
                    {on && <motion.span layoutId="shelf-glow" aria-hidden className="absolute inset-x-1 top-1 bottom-0 rounded-[40%] bg-[#FFE38A]/60 blur-md" />}
                    {done && (
                      <motion.span aria-hidden className="absolute -top-1 right-2 z-10 px-1.5 py-0.5 rounded-full bg-[#58CC02] text-white text-[9px] font-display font-extrabold border-2 border-white" animate={{ rotate: [-6, 6, -6] }} transition={{ duration: 1.6, repeat: Infinity }}>
                        Tercapai!
                      </motion.span>
                    )}
                    <motion.span className="relative block w-[86px] sm:w-[96px]" animate={on ? { y: [0, -6, 0] } : { y: 0 }} transition={on ? { duration: 1.6, repeat: Infinity, ease: "easeInOut" } : { duration: 0.2 }} whileHover={{ y: -4, rotate: -3 }}>
                      <PiggyCharacter character={skin.character} pct={pct} className="w-full h-auto" animated={on} />
                    </motion.span>
                    {/* label kertas tergantung di rak */}
                    <span className={cn("relative z-10 -mb-3 mt-0.5 max-w-full px-2 py-0.5 rounded-md border text-center shadow-sm", on ? "bg-[#FFFBEB] border-[#FFC800]" : "bg-white border-[#E6C9A8]")}>
                      <span className="block truncate font-display text-[11px] font-extrabold text-[#3D352E] max-w-[7.5rem]">{g.name}</span>
                      <span className="block text-[9px] font-bold tabular-nums text-[#7A6E65]">
                        {pct}% • {formatCompactRupiah(g.savedAmount)}
                      </span>
                    </span>
                  </button>
                </motion.li>
              );
            })}
          </AnimatePresence>
          {canAdd && (
            <li className="relative pb-4 px-1.5">
              <Plank />
              <button
                type="button"
                onClick={() => {
                  soundEffects.tactileClick();
                  onAdd();
                }}
                className="w-full h-[112px] sm:h-[120px] rounded-2xl border-2 border-dashed border-[#C9A27A] bg-white/50 hover:bg-white/80 flex flex-col items-center justify-center gap-1 cursor-pointer text-[#8A5A2E]"
              >
                <motion.span className="w-10 h-10 rounded-full bg-[#FFC800] border-2 border-[#3D352E] grid place-items-center text-[#3D352E]" animate={{ scale: [1, 1.1, 1] }} transition={{ duration: 1.6, repeat: Infinity }}>
                  <GlyphInline name="plus" className="w-5 h-5" />
                </motion.span>
                <span className="font-display text-[11px] font-extrabold">Celengan baru</span>
              </button>
            </li>
          )}
          {fillers.map((cls, i) => (
            <li key={`f${i}`} aria-hidden className={cn("relative pb-4 h-[132px]", cls)}>
              <Plank />
            </li>
          ))}
        </ul>
        {!canAdd && <p className="relative mt-3 text-[11px] font-bold text-[#8A5A2E]">Rak sudah penuh ({max} celengan). Hapus celengan yang sudah tercapai untuk membuat yang baru.</p>}
      </section>
    </MotionConfig>
  );
}

"use client";

/**
 * Pemilih tanggal satu bulan (V5.9) — dipakai di Catat Kas supaya pengguna bisa melompat ke bulan-bulan lalu
 * (akun baru yang menyusul mencatat), bukan hanya "hari ini" dan "kemarin".
 */
import React, { useMemo, useState } from "react";
import { GlyphInline } from "@/components/illustrations/GlyphIcons";
import { parseLocalDate } from "@/lib/dates";
import { soundEffects } from "@/lib/sound-effects";
import { cn } from "@/lib/utils";

const DOW = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];
const pad2 = (n: number) => String(n).padStart(2, "0");

export function MiniDatePicker({ value, min, max, onPick }: { value: string; min: string; max: string; onPick: (d: string) => void }) {
  const [view, setView] = useState(value.slice(0, 7));
  const [vy, vm] = view.split("-").map(Number);

  const cells = useMemo(() => {
    const first = `${vy}-${pad2(vm)}-01`;
    const lead = (parseLocalDate(first).getDay() + 6) % 7;
    const days = new Date(vy, vm, 0).getDate();
    const out: (string | null)[] = Array.from({ length: lead }, () => null);
    for (let d = 1; d <= days; d++) out.push(`${vy}-${pad2(vm)}-${pad2(d)}`);
    return out;
  }, [vy, vm]);

  const shift = (delta: number) => {
    soundEffects.tactileClick();
    const idx = vy * 12 + (vm - 1) + delta;
    setView(`${Math.floor(idx / 12)}-${pad2((idx % 12) + 1)}`);
  };
  const canPrev = `${vy}-${pad2(vm)}` > min.slice(0, 7);
  const canNext = `${vy}-${pad2(vm)}` < max.slice(0, 7);
  const title = parseLocalDate(`${vy}-${pad2(vm)}-01`).toLocaleDateString("id-ID", { month: "long", year: "numeric" });

  return (
    <div className="rounded-2xl bg-[#FFFDF9] border-2 border-[#E6DFD2] p-2.5 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <button type="button" aria-label="Bulan sebelumnya" disabled={!canPrev} onClick={() => shift(-1)} className="p-2 rounded-xl bg-white border border-[#E6DFD2] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed">
          <GlyphInline name="chevron_left" className="w-4 h-4" />
        </button>
        <span className="font-display text-sm font-extrabold text-[#3D352E]">{title}</span>
        <button type="button" aria-label="Bulan berikutnya" disabled={!canNext} onClick={() => shift(1)} className="p-2 rounded-xl bg-white border border-[#E6DFD2] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed">
          <GlyphInline name="chevron_right" className="w-4 h-4" />
        </button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center">
        {DOW.map((d) => (
          <span key={d} className="text-[10px] font-display font-extrabold uppercase text-[#7A6E65]">{d}</span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1" role="group" aria-label="Pilih tanggal catatan">
        {cells.map((d, i) => {
          if (!d) return <span key={`e${i}`} aria-hidden="true" />;
          const off = d < min || d > max;
          const on = d === value;
          return (
            <button
              key={d}
              type="button"
              disabled={off}
              aria-pressed={on}
              onClick={() => onPick(d)}
              className={cn(
                "py-2 rounded-xl border-2 font-display text-sm font-extrabold tabular-nums",
                on ? "bg-[#38B6FF] border-[#1E88E5] text-[#12324D]" : "bg-white border-[#EFE9DC] text-[#3D352E] hover:border-[#38B6FF]",
                off ? "opacity-30 cursor-not-allowed" : "cursor-pointer"
              )}
            >
              {Number(d.slice(8))}
            </button>
          );
        })}
      </div>
    </div>
  );
}

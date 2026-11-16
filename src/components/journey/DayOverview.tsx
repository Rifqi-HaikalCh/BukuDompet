"use client";

/**
 * Pelengkap kalender Ringkasan Kas (V5.9) — fitur dari "Kalender & Rekap Kas" lama yang dipindahkan ke sini:
 *  - StreakStrip: streak berjalan, rekor, dan perisai es (pembelian perisai tetap di Butik Pet, tidak diulang di sini).
 *  - DaySummary: pemasukan/pengeluaran/tabungan tanggal terpilih + sisa jatah aman hari itu + status (hemat/waspada).
 *  - TxFilter: saring daftar catatan menurut jenis.
 * Angka mingguan/bulanan sengaja TIDAK diulang di sini (sudah ada di Kalkulasi Otomatis, tab Minggu/Bulan, dan Pantau Tiap Bulan).
 */
import React from "react";
import Link from "next/link";
import { CozyIcon } from "@/components/illustrations/CozyIcons";
import { GlyphInline } from "@/components/illustrations/GlyphIcons";
import { formatRupiah } from "@/components/ui/CozyPrimitives";
import { totalShieldsFor } from "@/lib/streak-shields";
import { localDateStr } from "@/lib/dates";
import { soundEffects } from "@/lib/sound-effects";
import { cn } from "@/lib/utils";

export type TxFilterId = "all" | "expense" | "income" | "saving";

export const TX_FILTERS: { id: TxFilterId; label: string }[] = [
  { id: "all", label: "Semua" },
  { id: "expense", label: "Pengeluaran" },
  { id: "income", label: "Pemasukan" },
  { id: "saving", label: "Tabungan" },
];

export function StreakStrip({ profile }: { profile: { current_streak: number; longest_streak: number; isColdStreakMode?: boolean; streak_freeze_count: number; free_shield_left?: number; free_shield_month?: string } }) {
  const cold = Boolean(profile.isColdStreakMode);
  const shields = totalShieldsFor(profile as Parameters<typeof totalShieldsFor>[0], localDateStr());
  return (
    <div className={cn("rounded-2xl border-2 px-3.5 py-2.5 flex items-center gap-3 flex-wrap min-w-0", cold ? "bg-[#EBF3F9] border-[#B8D4E8]" : "bg-[#FFFBEB] border-[#FDE08D]")}>
      <CozyIcon name="flame_streak" size={30} animated={!cold} className="shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="font-display text-sm font-extrabold text-[#3D352E] leading-snug">
          Streak {profile.current_streak} hari{cold ? " (padam)" : ""}
        </p>
        <p className="text-[11px] font-bold text-[#7A6E65] leading-snug">Rekor terpanjang {profile.longest_streak} hari</p>
      </div>
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#E3F4FF] border border-[#9AD2FF] text-xs font-display font-extrabold text-[#1565C0]" title="Perisai es melindungi streak saat kamu lupa mencatat">
        <CozyIcon name="ice_shield" size={16} /> {shields} perisai
      </span>
      <Link href="/app/pets?tab=shop" className="text-[11px] font-display font-extrabold text-[#1565C0] underline">
        Beli perisai
      </Link>
    </div>
  );
}

export function DaySummary({ income, expense, saving, dssl, isToday, zeroSpend, frozen }: { income: number; expense: number; saving: number; dssl: number; isToday: boolean; zeroSpend: boolean; frozen: boolean }) {
  const left = Math.max(0, dssl - expense);
  const over = expense > dssl * 1.05;
  const status = frozen
    ? { text: "Dilindungi perisai es", cls: "bg-[#E3F4FF] text-[#1565C0] border-[#9AD2FF]" }
    : zeroSpend
    ? { text: "Hari hemat", cls: "bg-[#EFFBE6] text-[#2E6F00] border-[#C3EFA4]" }
    : over
    ? { text: "Melewati jatah harian", cls: "bg-[#FFF2F0] text-[#8F2A1B] border-[#FFCDC6]" }
    : expense > 0
    ? { text: "Dalam jatah harian", cls: "bg-[#EFFBE6] text-[#2E6F00] border-[#C3EFA4]" }
    : null;
  return (
    <div className="rounded-2xl bg-white border-2 border-[#E6DFD2] p-3 space-y-2.5 min-w-0">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <Cell label="Pemasukan" value={`+${formatRupiah(income)}`} cls="text-[#2E6F00]" />
        <Cell label="Pengeluaran" value={`-${formatRupiah(expense)}`} cls="text-[#C83E2B]" />
        <Cell label="Tabungan" value={formatRupiah(saving)} cls="text-[#1565C0]" />
        <Cell label={isToday ? "Sisa jatah aman" : "Sisa jatah hari itu"} value={formatRupiah(left)} cls="text-[#3D352E]" />
      </div>
      {status && <span className={cn("inline-flex items-center px-2.5 py-1 rounded-full border text-[11px] font-display font-extrabold", status.cls)}>{status.text}</span>}
    </div>
  );
}

function Cell({ label, value, cls }: { label: string; value: string; cls: string }) {
  return (
    <div className="rounded-xl bg-[#F7F3EB] border border-[#E6DFD2] px-2.5 py-2 min-w-0">
      <p className="text-[10px] font-bold text-[#7A6E65] leading-snug">{label}</p>
      <p className={cn("font-display text-sm font-extrabold tabular-nums break-words", cls)}>{value}</p>
    </div>
  );
}

export function TxFilter({ value, onChange }: { value: TxFilterId; onChange: (v: TxFilterId) => void }) {
  return (
    <div role="group" aria-label="Saring jenis catatan" className="flex items-center gap-1.5 flex-wrap">
      <GlyphInline name="sort" className="w-4 h-4 text-[#7A6E65]" />
      {TX_FILTERS.map((f) => (
        <button
          key={f.id}
          type="button"
          aria-pressed={value === f.id}
          onClick={() => {
            soundEffects.tactileClick();
            onChange(f.id);
          }}
          className={cn(
            "px-3 py-1 rounded-xl border-2 text-xs font-display font-extrabold cursor-pointer",
            value === f.id ? "bg-[#38B6FF] border-[#1E88E5] text-[#12324D]" : "bg-[#F7F3EB] border-[#E6DFD2] text-[#3D352E] hover:bg-white"
          )}
        >
          {f.label}
        </button>
      ))}
    </div>
  );
}

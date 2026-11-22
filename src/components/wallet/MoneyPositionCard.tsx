"use client";

/**
 * Posisi Uang (V6.1): anggaran bulan ini, uang yang sudah diterima, saldo menurut catatan,
 * dan saldo rekening yang terakhir dicek. Dipakai di halaman Kas (bisa cek saldo) dan
 * halaman Supervisor (hanya baca).
 */
import React, { useMemo, useState } from "react";
import { CozyCard, TactileButton, formatRupiah } from "@/components/ui/CozyPrimitives";
import { MoneyInput, toInt } from "@/components/ui/MoneyInput";
import { GlyphInline } from "@/components/illustrations/GlyphIcons";
import { useBukuDompetStore } from "@/store/useBukuDompetStore";
import { useFinanceStore } from "@/store/useFinanceStore";
import { useFinanceContext } from "@/lib/use-finance";
import { moneyPosition } from "@/lib/finance/position";
import { localDateStr, shortDateLabel } from "@/lib/dates";
import { cn } from "@/lib/utils";
import type { FinTx } from "@/lib/finance/types";

function diffText(d: number): string {
  if (d === 0) return "pas dengan catatan";
  return d < 0 ? `kurang ${formatRupiah(-d)} dari catatan` : `lebih ${formatRupiah(d)} dari catatan`;
}

export function MoneyPositionCard({ userId, readOnly = false, name }: { userId: string; readOnly?: boolean; name?: string }) {
  const ctx = useFinanceContext(userId);
  const txs = useBukuDompetStore((s) => s.transactions) as unknown as FinTx[];
  const wallets = useFinanceStore((s) => s.subWallets);
  const recs = useFinanceStore((s) => s.reconciliations);
  const reconcile = useFinanceStore((s) => s.reconcileCash);
  const [open, setOpen] = useState(false);
  const [actual, setActual] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const today = localDateStr();

  const pos = useMemo(
    () =>
      ctx
        ? moneyPosition({ userId, budget: ctx.budget.monthlyBudget, range: { start: ctx.cycle.start, end: ctx.cycle.end }, today, txs, wallets, reconciliations: recs })
        : null,
    [ctx, userId, today, txs, wallets, recs],
  );
  if (!pos) return null;

  const who = readOnly ? name ?? "Anak" : "Kamu";
  const pct = pos.budget > 0 ? Math.min(100, Math.round((pos.received / pos.budget) * 100)) : 0;
  const last = pos.lastCheck;
  const showBudgetNote = pos.budgetLeft > 0 && pos.budgetLeft - pos.expectedCash >= 10_000;

  return (
    <CozyCard tone="white" className="space-y-3 min-w-0" data-tour="kas-position">
      <div className="flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 font-display text-sm font-extrabold text-[#3D352E]">
          <GlyphInline name="magnifier" className="w-5 h-5" /> Posisi Uang Bulan Ini
        </h3>
        {pos.budget > 0 && <span className="text-[11px] font-bold text-[#7A6E65] tabular-nums">{pct}% diterima</span>}
      </div>

      {/* Anggaran vs sudah diterima */}
      <div className="space-y-1.5">
        <div className="flex items-baseline justify-between gap-2 text-xs font-bold text-[#7A6E65]">
          <span>Anggaran bulan ini</span>
          <span className="font-display font-extrabold text-[#3D352E] tabular-nums">{formatRupiah(pos.budget)}</span>
        </div>
        <div className="h-3 rounded-full bg-[#F2EDE4] overflow-hidden" role="progressbar" aria-label="Uang yang sudah diterima dari anggaran" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
          <div className="h-full rounded-full bg-[#58CC02] transition-all" style={{ width: `${pct}%` }} />
        </div>
        <div className="grid grid-cols-2 gap-2 text-xs font-bold">
          <div>
            <p className="text-[#2E6F00]">Sudah diterima</p>
            <p className="font-display font-extrabold text-[#3D352E] tabular-nums">{formatRupiah(pos.received)}</p>
          </div>
          <div className="text-right">
            <p className="text-[#7A6E65]">Belum diterima</p>
            <p className="font-display font-extrabold text-[#3D352E] tabular-nums">{formatRupiah(pos.notYetReceived)}</p>
          </div>
        </div>
        {pos.receivedPending > 0 && (
          <p className="text-[11px] font-bold text-[#B07A00]">{formatRupiah(pos.receivedPending)} di antaranya masih menunggu persetujuan Supervisor.</p>
        )}
      </div>

      {/* Saldo catatan vs saldo rekening */}
      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-2xl bg-[#EEF8FF] border-2 border-[#BCE3FF] p-3 min-w-0">
          <p className="text-[11px] font-bold text-[#1E6FB8]">Saldo menurut catatan</p>
          <p className="font-display text-base font-extrabold text-[#3D352E] tabular-nums truncate">{formatRupiah(pos.expectedCash)}</p>
          <p className="text-[10px] font-bold text-[#7A6E65] leading-snug">uang diterima − pengeluaran − tabungan</p>
        </div>
        <div className={cn("rounded-2xl border-2 p-3 min-w-0", last && last.difference !== 0 ? "bg-[#FFF2F0] border-[#FFCDC6]" : "bg-[#EFFBE6] border-[#C3EFA4]")}>
          <p className="text-[11px] font-bold text-[#3D352E]">Saldo rekening dicek</p>
          {last ? (
            <>
              <p className="font-display text-base font-extrabold text-[#3D352E] tabular-nums truncate">{formatRupiah(last.actualCash)}</p>
              <p className="text-[10px] font-bold text-[#7A6E65] leading-snug">
                {shortDateLabel(last.date)} · {diffText(last.difference)}
              </p>
            </>
          ) : (
            <p className="text-xs font-bold text-[#7A6E65] leading-snug pt-1">Belum pernah dicek</p>
          )}
        </div>
      </div>

      {showBudgetNote && (
        <p className="text-[11px] font-bold text-[#7A6E65] leading-snug">
          Sisa anggaran {formatRupiah(pos.budgetLeft)} adalah batas belanja sampai akhir bulan. Uang yang benar-benar ada sekarang sekitar {formatRupiah(Math.max(0, pos.expectedCash))}.
        </p>
      )}

      {(!last || last.stale) && (
        <p className="text-[11px] font-extrabold text-[#B07A00]">
          {last ? `Terakhir dicek ${last.daysAgo} hari lalu. ` : ""}
          {readOnly ? `Minta ${who} membuka aplikasi bank atau dompet digital, lalu mencocokkan saldonya.` : "Buka aplikasi bank atau dompet digitalmu, lalu cocokkan saldonya di sini."}
        </p>
      )}

      {!readOnly && (
        <div className="space-y-2">
          {!open ? (
            <TactileButton type="button" variant="sky" size="md" fullWidth onClick={() => { setOpen(true); setMsg(null); }}>
              Cek saldo rekening
            </TactileButton>
          ) : (
            <div className="flex items-end gap-2">
              <MoneyInput className="flex-1" label="Saldo rekening sekarang" value={actual} onChange={setActual} />
              <TactileButton
                type="button"
                variant="matcha"
                size="md"
                disabled={actual === ""}
                onClick={() => {
                  const res = reconcile(userId, toInt(actual));
                  setMsg({ ok: res.success, text: res.success && res.difference ? `${res.message} Selisihnya sudah dicatat sebagai penyesuaian.` : res.message });
                  if (res.success) {
                    setActual("");
                    setOpen(false);
                  }
                }}
              >
                Simpan
              </TactileButton>
            </div>
          )}
          {msg && (
            <p role="status" className={cn("text-xs font-extrabold", msg.ok ? "text-[#2E6F00]" : "text-[#C83E2B]")}>
              {msg.text}
            </p>
          )}
        </div>
      )}
    </CozyCard>
  );
}

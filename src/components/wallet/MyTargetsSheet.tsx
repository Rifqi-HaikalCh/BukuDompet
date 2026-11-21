"use client";

/**
 * Atur Target Saya (V5.7, disempurnakan V5.8) — pengguna mengubah sendiri anggaran dan target tabungan wajibnya,
 * dan memilih cara menerima uang: sekaligus per bulan, atau per minggu (uang "terbuka" minggu demi minggu).
 * Tanggal mulai siklus dan kebijakan sisa uang tetap diatur Supervisor (juga ditegakkan server, migrasi 008).
 */
import React, { useState } from "react";
import { CozySheet } from "@/components/ui/CozySheet";
import { TactileButton, formatRupiah } from "@/components/ui/CozyPrimitives";
import { MoneyInput, toInt } from "@/components/ui/MoneyInput";
import { GlyphInline } from "@/components/illustrations/GlyphIcons";
import { useFinanceStore } from "@/store/useFinanceStore";
import { useFinanceContext } from "@/lib/use-finance";
import { validateBudgetInput, weeklyToMonthly, type BudgetErrors, type BudgetInput, type BudgetWarning } from "@/lib/finance/budget";
import { soundEffects } from "@/lib/sound-effects";
import { cn } from "@/lib/utils";

const LABEL = "block text-xs font-display font-extrabold uppercase tracking-wider text-[#7A6E65] mb-1.5";
export const QUICK_WEEKLY = [100_000, 250_000, 500_000, 750_000];

export function Seg<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: { id: T; label: string; hint: string }[]; label: string }) {
  return (
    <div role="group" aria-label={label}>
      <p className={LABEL}>{label}</p>
      <div className="grid grid-cols-2 gap-2 bg-[#F7F3EB] p-1.5 rounded-2xl border-2 border-[#E6DFD2]">
        {options.map((o) => (
          <button
            key={o.id}
            type="button"
            aria-pressed={value === o.id}
            onClick={() => {
              soundEffects.tactileClick();
              onChange(o.id);
            }}
            className={cn(
              "p-2.5 rounded-xl text-left transition-all cursor-pointer min-w-0",
              value === o.id ? "bg-white border-2 border-[#38B6FF] border-b-[4px] border-b-[#1E88E5]" : "border-2 border-transparent opacity-80"
            )}
          >
            <span className="block font-display text-sm font-extrabold text-[#3D352E]">{o.label}</span>
            <span className="block text-[11px] font-bold text-[#7A6E65] leading-snug">{o.hint}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

export function MyTargetsSheet({ userId, open, onOpenChange }: { userId: string; open: boolean; onOpenChange: (o: boolean) => void }) {
  const ctx = useFinanceContext(userId);
  const save = useFinanceStore((s) => s.saveBudgetConfig);
  const [mode, setMode] = useState<"monthly" | "weekly" | null>(null);
  const [budget, setBudget] = useState<string | null>(null);
  const [weekly, setWeekly] = useState<string | null>(null);
  const [saving, setSaving] = useState<string | null>(null);
  const [scope, setScope] = useState<"current_month" | "this_month_only">("current_month");
  const [errors, setErrors] = useState<BudgetErrors>({});
  const [warning, setWarning] = useState<BudgetWarning | null>(null);
  const [fail, setFail] = useState<string | null>(null);

  if (!ctx) return null;
  const cur = ctx.budget;
  const curMode = cur.incomeMode ?? "monthly";
  const incomeMode = mode ?? curMode;
  const weeklyAmount = weekly === null ? cur.weeklyAmount ?? 0 : toInt(weekly);
  // Target bulanan selalu bisa diisi sendiri. Pada mode mingguan, bila belum diisi sendiri, diusulkan dari uang per minggu.
  const suggested = weeklyToMonthly(weeklyAmount);
  const monthlyBudget = budget !== null ? toInt(budget) : incomeMode === "weekly" && weekly !== null ? suggested : cur.monthlyBudget;
  const mandatorySavingsTarget = saving === null ? cur.mandatorySavingsTarget : toInt(saving);
  const spendable = Math.max(0, monthlyBudget - mandatorySavingsTarget);

  const reset = () => {
    setMode(null);
    setBudget(null);
    setWeekly(null);
    setSaving(null);
    setErrors({});
    setWarning(null);
    setFail(null);
  };

  const submit = (acknowledged: boolean) => {
    const payload: BudgetInput = {
      monthlyBudget,
      mandatorySavingsTarget,
      // Tanggal siklus & kebijakan sisa uang tidak diubah dari sini.
      cycleStartDay: cur.cycleStartDay,
      rolloverPolicy: cur.rolloverPolicy,
      effectiveScope: scope,
      incomeMode,
      ...(incomeMode === "weekly" ? { weeklyAmount } : {}),
    };
    const v = validateBudgetInput(payload);
    setErrors(v.errors);
    setFail(null);
    if (!v.ok) return;
    const res = save(userId, payload, { acknowledged });
    if (res.warning) {
      setWarning(res.warning);
      return;
    }
    if (!res.success) {
      if (res.errors) setErrors(res.errors as BudgetErrors);
      else setFail(res.message);
      return;
    }
    reset();
    onOpenChange(false);
  };

  const sub =
    curMode === "weekly"
      ? `Sekarang ${formatRupiah(cur.weeklyAmount ?? 0)} per minggu • tabungan wajib ${formatRupiah(cur.mandatorySavingsTarget)} per bulan`
      : `Sekarang ${formatRupiah(cur.monthlyBudget)} per bulan • tabungan wajib ${formatRupiah(cur.mandatorySavingsTarget)}`;

  return (
    <CozySheet
      open={open}
      onOpenChange={(o) => {
        if (!o) reset();
        onOpenChange(o);
      }}
      title="Atur Target Saya"
      description={sub}
      icon={<GlyphInline name="coin" className="w-7 h-7" />}
      maxWidthClass="md:max-w-lg"
      footer={
        warning ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <TactileButton type="button" variant="white" size="lg" onClick={() => setWarning(null)}>
              Ubah lagi
            </TactileButton>
            <TactileButton type="button" variant="matcha" size="lg" onClick={() => submit(true)}>
              Tetap terapkan
            </TactileButton>
          </div>
        ) : (
          <TactileButton type="button" variant="matcha" size="lg" fullWidth onClick={() => submit(false)}>
            Simpan Target
          </TactileButton>
        )
      }
    >
      <div className="space-y-4">
        {warning && (
          <p role="alert" className="rounded-2xl border-2 border-[#FDE08D] bg-[#FFFBEB] p-3 text-xs font-bold text-[#8A6A00] leading-relaxed">
            Target baru {formatRupiah(monthlyBudget)} lebih kecil dari uang yang sudah terpakai bulan ini ({formatRupiah(ctx.totals.ownSpent)}), jadi bulan ini langsung berstatus melebihi target. Lanjutkan?
          </p>
        )}
        {fail && (
          <p role="alert" className="rounded-2xl border-2 border-[#FFCDC6] bg-[#FFF2F0] p-3 text-xs font-bold text-[#8F2A1B] leading-relaxed">
            {fail}
          </p>
        )}

        <Seg
          label="Cara menerima uang"
          value={incomeMode}
          onChange={setMode}
          options={[
            { id: "monthly", label: "Per bulan", hint: "Uang diterima sekaligus" },
            { id: "weekly", label: "Per minggu", hint: "Diterima tiap minggu" },
          ]}
        />

        {incomeMode === "weekly" && (
          <div className="space-y-2">
            <MoneyInput
              label="Uang yang diterima per minggu"
              value={weekly ?? String(cur.weeklyAmount ?? "")}
              onChange={setWeekly}
              hint="Uang baru terbuka tiap minggu, jadi tidak terbagi habis di awal bulan."
            />
            <div className="flex gap-1.5 flex-wrap">
              {QUICK_WEEKLY.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => {
                    soundEffects.tactileClick();
                    setWeekly(String(q));
                  }}
                  className="px-3 py-1 rounded-xl border border-[#E6DFD2] border-b-[2px] border-b-[#D4C9B4] bg-[#F7F3EB] hover:bg-white font-display font-extrabold tabular-nums text-xs text-[#3D352E] cursor-pointer"
                >
                  {q.toLocaleString("id-ID")}
                </button>
              ))}
            </div>
            {errors.weeklyAmount && <p className="text-xs font-bold text-[#C83E2B]">{errors.weeklyAmount}</p>}
          </div>
        )}

        <div>
          <MoneyInput
            label="Target uang bulanan (budget)"
            value={budget ?? String(monthlyBudget)}
            onChange={setBudget}
            hint={incomeMode === "weekly" ? `Isi sesuai uang yang kamu terima sebulan. Usulan dari hitungan mingguan: ${formatRupiah(suggested)}.` : undefined}
          />
          {incomeMode === "weekly" && weeklyAmount > 0 && budget !== null && toInt(budget) !== suggested && (
            <button type="button" onClick={() => setBudget(null)} className="mt-1 text-[11px] font-display font-extrabold text-[#1565C0] underline cursor-pointer">
              Pakai usulan {formatRupiah(suggested)}
            </button>
          )}
          {errors.monthlyBudget && <p className="mt-1 text-xs font-bold text-[#C83E2B]">{errors.monthlyBudget}</p>}
        </div>

        <div>
          <MoneyInput label="Target tabungan wajib per bulan" value={saving ?? String(cur.mandatorySavingsTarget)} onChange={setSaving} />
          {errors.mandatorySavingsTarget && <p className="mt-1 text-xs font-bold text-[#C83E2B]">{errors.mandatorySavingsTarget}</p>}
        </div>

        <div className="rounded-2xl bg-[#EFFBE6] border-2 border-[#C3EFA4] p-3 space-y-0.5">
          <p className="text-[11px] font-display font-extrabold uppercase tracking-wider text-[#46A302]">Boleh dipakai tiap bulan</p>
          <p className="font-display text-xl font-extrabold tabular-nums text-[#2E6F00]">{formatRupiah(spendable)}</p>
          <p className="text-[11px] font-bold text-[#3D352E]/70">Budget {formatRupiah(monthlyBudget)} dikurangi tabungan wajib {formatRupiah(mandatorySavingsTarget)}.</p>
        </div>

        <Seg
          label="Berlaku untuk"
          value={scope}
          onChange={(v) => {
            setScope(v);
            setWarning(null);
          }}
          options={[
            { id: "current_month", label: "Semua bulan", hint: "Mulai bulan ini dan seterusnya" },
            { id: "this_month_only", label: "Hanya bulan ini", hint: "Bulan depan kembali ke aturan lama" },
          ]}
        />

        <p className="text-[11px] font-bold text-[#7A6E65] leading-relaxed">
          Tanggal mulai siklus ({cur.cycleStartDay}) dan kebijakan sisa uang akhir bulan tetap diatur Supervisor.
        </p>
      </div>
    </CozySheet>
  );
}

/** Kartu ringkas target milik pengguna + tombol ubah. Dipakai di Jurnal Kas dan Dompet. */
export function MyTargetsCard({ userId }: { userId: string }) {
  const ctx = useFinanceContext(userId);
  const [open, setOpen] = useState(false);
  if (!ctx) return null;
  const weekly = ctx.budget.incomeMode === "weekly";
  const spendable = Math.max(0, ctx.budget.monthlyBudget - ctx.budget.mandatorySavingsTarget);
  return (
    <>
      <div className="rounded-3xl bg-white border-2 border-[#E6DFD2] border-b-[4px] border-b-[#D4C9B4] p-4 space-y-3 min-w-0">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="min-w-0">
            <p className="font-display text-base font-extrabold text-[#3D352E] leading-snug">Target Bulananku</p>
            <p className="text-xs font-bold text-[#7A6E65] leading-snug">
              {weekly ? "Uang diterima per minggu. Kamu bisa mengubahnya kapan saja." : "Kamu bisa mengubahnya kapan saja sesuai kebutuhan."}
            </p>
          </div>
          <TactileButton type="button" variant="white" size="sm" onClick={() => setOpen(true)}>
            <GlyphInline name="pencil" /> Ubah Target
          </TactileButton>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div className="p-3 rounded-2xl bg-[#F7F3EB] border-2 border-[#E6DFD2] min-w-0">
            <p className="text-[11px] font-bold text-[#7A6E65]">{weekly ? "Uang per minggu" : "Target uang bulanan"}</p>
            <p className="font-display text-base font-extrabold tabular-nums text-[#3D352E] break-words">{formatRupiah(weekly ? ctx.budget.weeklyAmount ?? 0 : ctx.budget.monthlyBudget)}</p>
            {weekly && <p className="text-[11px] font-bold text-[#7A6E65]">≈ {formatRupiah(ctx.budget.monthlyBudget)} / bulan</p>}
          </div>
          <div className="p-3 rounded-2xl bg-[#FFFBEB] border-2 border-[#FDE08D] min-w-0">
            <p className="text-[11px] font-bold text-[#7A6E65]">Target tabungan</p>
            <p className="font-display text-base font-extrabold tabular-nums text-[#4A3500] break-words">{formatRupiah(ctx.budget.mandatorySavingsTarget)}</p>
          </div>
          <div className="p-3 rounded-2xl bg-[#EFFBE6] border-2 border-[#C3EFA4] min-w-0">
            <p className="text-[11px] font-bold text-[#7A6E65]">Boleh dipakai</p>
            <p className="font-display text-base font-extrabold tabular-nums text-[#2E6F00] break-words">{formatRupiah(spendable)}</p>
          </div>
        </div>
        {ctx.budget.isOverride && (
          <p className="rounded-2xl bg-[#FFFBEB] border-2 border-[#FDE08D] p-2.5 text-[11px] font-bold text-[#6B4A00] leading-relaxed">
            Target ini <strong>khusus bulan ini</strong>. Bulan depan kembali ke aturan dasar.
          </p>
        )}
        {weekly && (
          <p className="rounded-2xl bg-[#EEF8FF] border-2 border-[#BCE3FF] p-2.5 text-[11px] font-bold text-[#1B4F7A] leading-relaxed">
            Uang yang sudah terbuka sampai hari ini: <strong>{formatRupiah(ctx.unlockedBudget)}</strong> dari {formatRupiah(ctx.budget.monthlyBudget)}. Sisanya terbuka tiap minggu.
          </p>
        )}
        {ctx.budget.hasPendingChange && ctx.budget.pending && (
          <p className="rounded-2xl bg-[#EEF8FF] border-2 border-[#BCE3FF] p-2.5 text-[11px] font-bold text-[#1B4F7A] leading-relaxed">
            Target baru {formatRupiah(ctx.budget.pending.monthlyBudget)} (tabungan {formatRupiah(ctx.budget.pending.mandatorySavingsTarget)}) akan berlaku mulai siklus {ctx.budget.pending.effectiveFromCycle}.
          </p>
        )}
      </div>
      <MyTargetsSheet userId={userId} open={open} onOpenChange={setOpen} />
    </>
  );
}

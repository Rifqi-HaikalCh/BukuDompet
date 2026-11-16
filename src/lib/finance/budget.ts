/**
 * Konfigurasi anggaran yang diatur Supervisor. Admin hanya mengisi nilai awal akun (supaya tidak ada
 * pembagian dengan nol); setelah itu Supervisor yang menentukan anggaran, tabungan wajib, tanggal siklus
 * dan kebijakan sisa bulan.
 */
import { cycleKeyOf, clampStartDay, nextCycleKey, MAX_CYCLE_START_DAY, MIN_CYCLE_START_DAY } from "./cycle";
import type { BudgetConfig, BudgetOverride, BudgetSnapshot, EffectiveScope, RolloverPolicy } from "./types";

export const DEFAULT_MONTHLY_BUDGET = 1_500_000;
export const ROLLOVER_POLICIES: { id: RolloverPolicy; label: string; hint: string }[] = [
  { id: "split_choice", label: "Anak memilih (bagi dua)", hint: "Anak menentukan berapa ke Brankas dan berapa dibawa ke bulan berikutnya." },
  { id: "auto_vault", label: "Otomatis ke Brankas", hint: "Seluruh sisa operasional langsung masuk Brankas Tabungan." },
  { id: "auto_carryover", label: "Otomatis dibawa ke bulan depan", hint: "Seluruh sisa menjadi saldo bawaan bulan berikutnya." },
];

export const budgetConfigId = (userId: string) => `bc-${userId}`;

/** Rata-rata minggu per bulan (52/12). Dipakai mengubah uang mingguan menjadi anggaran bulanan. */
export const WEEKS_PER_MONTH = 52 / 12;
/** Jumlah minggu maksimum yang bisa "terbuka" dalam satu siklus. */
export const MAX_WEEKS_IN_CYCLE = 5;

/** Anggaran bulanan dari uang mingguan: 500.000/minggu menjadi 2.167.000 (dibulatkan ke Rp1.000). */
export const weeklyToMonthly = (weekly: number): number => Math.round((weekly * WEEKS_PER_MONTH) / 1000) * 1000;

/**
 * Uang yang sudah "terbuka" pada hari ke-`daysElapsed` siklus (0 = hari pertama). Mode bulanan: seluruh anggaran.
 * Mode mingguan: uang per minggu x minggu yang sudah berjalan (minggu ke-1 terbuka di hari pertama), maksimal anggaran.
 */
export function unlockedBudget(b: { monthlyBudget: number; incomeMode?: "monthly" | "weekly"; weeklyAmount?: number }, daysElapsed: number): number {
  if (b.incomeMode !== "weekly" || !(Number(b.weeklyAmount) > 0)) return b.monthlyBudget;
  const weeks = Math.min(MAX_WEEKS_IN_CYCLE, Math.floor(Math.max(0, daysElapsed) / 7) + 1);
  return Math.min(b.monthlyBudget, Math.round(Number(b.weeklyAmount)) * weeks);
}

export interface BudgetInput {
  monthlyBudget: number;
  mandatorySavingsTarget: number;
  cycleStartDay: number;
  rolloverPolicy: RolloverPolicy;
  effectiveScope: EffectiveScope;
  incomeMode?: "monthly" | "weekly";
  weeklyAmount?: number;
}

export type BudgetErrors = Partial<Record<"monthlyBudget" | "mandatorySavingsTarget" | "cycleStartDay" | "rolloverPolicy" | "weeklyAmount", string>>;

export function validateBudgetInput(i: Partial<BudgetInput>): { ok: boolean; errors: BudgetErrors } {
  const errors: BudgetErrors = {};
  const budget = Number(i.monthlyBudget);
  const saving = Number(i.mandatorySavingsTarget);
  const day = Number(i.cycleStartDay);
  if (!Number.isFinite(budget) || !Number.isInteger(budget) || budget <= 0) {
    errors.monthlyBudget = "Anggaran bulanan harus bilangan bulat lebih dari Rp0.";
  }
  if (!Number.isFinite(saving) || !Number.isInteger(saving) || saving < 0) {
    errors.mandatorySavingsTarget = "Tabungan wajib tidak boleh negatif.";
  } else if (!errors.monthlyBudget && saving >= budget) {
    errors.mandatorySavingsTarget = "Tabungan wajib harus lebih kecil dari anggaran bulanan, supaya masih ada uang untuk dipakai.";
  }
  if (!Number.isInteger(day) || day < MIN_CYCLE_START_DAY || day > MAX_CYCLE_START_DAY) {
    errors.cycleStartDay = `Tanggal mulai siklus harus antara ${MIN_CYCLE_START_DAY} dan ${MAX_CYCLE_START_DAY}.`;
  }
  if (i.incomeMode === "weekly") {
    const w = Number(i.weeklyAmount);
    if (!Number.isFinite(w) || !Number.isInteger(w) || w <= 0) errors.weeklyAmount = "Uang per minggu harus lebih dari Rp0.";
  }
  if (!ROLLOVER_POLICIES.some((p) => p.id === i.rolloverPolicy)) {
    errors.rolloverPolicy = "Pilih kebijakan sisa bulan.";
  }
  return { ok: Object.keys(errors).length === 0, errors };
}

export interface BudgetWarning {
  level: "warn";
  message: string;
  recommendedScope: "next_month";
}

/** Peringatan eksplisit bila anggaran baru lebih kecil dari yang sudah terpakai pada siklus berjalan. */
export function budgetChangeWarning(a: { scope: EffectiveScope; newBudget: number; spentThisCycle: number }): BudgetWarning | null {
  if (a.scope === "next_month") return null;
  if (!(a.newBudget < a.spentThisCycle)) return null;
  return {
    level: "warn",
    recommendedScope: "next_month",
    message: `Anggaran baru lebih kecil dari yang sudah terpakai bulan ini. Anak sudah memakai Rp${a.spentThisCycle.toLocaleString("id-ID")} sehingga langsung berstatus melebihi anggaran. Disarankan memilih "Berlaku bulan depan".`,
  };
}

/** Nilai awal dari profil (Admin) — selalu valid: anggaran > 0 dan tabungan wajib < anggaran. */
export function defaultBudgetFor(profile: { monthly_budget_target?: number; monthly_saving_target?: number }): BudgetSnapshot {
  const budget = Number(profile.monthly_budget_target);
  const monthlyBudget = Number.isFinite(budget) && budget > 0 ? Math.round(budget) : DEFAULT_MONTHLY_BUDGET;
  const sv = Number(profile.monthly_saving_target);
  const raw = Number.isFinite(sv) && sv >= 0 ? Math.round(sv) : Math.round(monthlyBudget * 0.2);
  const mandatorySavingsTarget = raw >= monthlyBudget ? Math.round(monthlyBudget * 0.2) : raw;
  return { monthlyBudget, mandatorySavingsTarget, cycleStartDay: 1, incomeMode: "monthly" };
}

export interface ActiveBudget extends BudgetSnapshot {
  rolloverPolicy: RolloverPolicy;
  cycleKey: string;
  /** true bila ada perubahan yang dijadwalkan untuk siklus berikutnya. */
  hasPendingChange: boolean;
  pending?: BudgetSnapshot & { effectiveFromCycle: string };
  /** true bila siklus ini memakai aturan khusus "hanya bulan ini". */
  isOverride?: boolean;
}

/** Anggaran yang berlaku pada `dateStr`. Tanpa konfigurasi Supervisor dipakai nilai awal dari profil. */
export function activeBudgetAt(cfg: BudgetConfig | undefined, dateStr: string, fallback: BudgetSnapshot): ActiveBudget {
  if (!cfg) {
    return { ...fallback, rolloverPolicy: "split_choice", cycleKey: cycleKeyOf(dateStr, fallback.cycleStartDay), hasPendingChange: false };
  }
  const monthKey = dateStr.slice(0, 7);
  const useCurrent = cycleKeyOf(dateStr, cfg.cycleStartDay) >= cfg.effectiveFromCycle || (!cfg.previous && monthKey >= cfg.effectiveFromCycle);
  const snap: BudgetSnapshot = useCurrent || !cfg.previous ? cfg : cfg.previous;
  const cycleKey = cycleKeyOf(dateStr, snap.cycleStartDay);
  const pendingNow = !useCurrent && Boolean(cfg.previous);
  const ov = cfg.monthOverrides?.[cycleKey];
  const eff: BudgetSnapshot = ov ? { cycleStartDay: snap.cycleStartDay, monthlyBudget: ov.monthlyBudget, mandatorySavingsTarget: ov.mandatorySavingsTarget, incomeMode: ov.incomeMode, weeklyAmount: ov.weeklyAmount } : snap;
  return {
    monthlyBudget: eff.monthlyBudget,
    mandatorySavingsTarget: eff.mandatorySavingsTarget,
    cycleStartDay: eff.cycleStartDay,
    incomeMode: eff.incomeMode ?? "monthly",
    ...(eff.weeklyAmount ? { weeklyAmount: eff.weeklyAmount } : {}),
    ...(ov ? { isOverride: true } : {}),
    rolloverPolicy: cfg.rolloverPolicy,
    cycleKey,
    hasPendingChange: pendingNow,
    pending: pendingNow
      ? { monthlyBudget: cfg.monthlyBudget, mandatorySavingsTarget: cfg.mandatorySavingsTarget, cycleStartDay: cfg.cycleStartDay, incomeMode: cfg.incomeMode ?? "monthly", ...(cfg.weeklyAmount ? { weeklyAmount: cfg.weeklyAmount } : {}), effectiveFromCycle: cfg.effectiveFromCycle }
      : undefined,
  };
}

/** Bangun dokumen konfigurasi baru dari input Supervisor (input sudah divalidasi pemanggil). */
export function applyBudgetChange(
  prev: BudgetConfig | undefined,
  input: BudgetInput,
  ctx: { userId: string; byId: string; today: string; nowIso: string; fallback: BudgetSnapshot },
): BudgetConfig {
  const active = activeBudgetAt(prev, ctx.today, ctx.fallback);
  const previous: BudgetSnapshot = {
    monthlyBudget: active.monthlyBudget,
    mandatorySavingsTarget: active.mandatorySavingsTarget,
    cycleStartDay: active.cycleStartDay,
    incomeMode: active.incomeMode,
    ...(active.weeklyAmount ? { weeklyAmount: active.weeklyAmount } : {}),
  };
  const day = clampStartDay(input.cycleStartDay);
  const mode = input.incomeMode ?? active.incomeMode ?? "monthly";
  const weekly = mode === "weekly" ? Math.round(Number(input.weeklyAmount ?? active.weeklyAmount ?? 0)) : 0;
  const keepOverrides = (drop?: string): Record<string, BudgetOverride> | undefined => {
    const o: Record<string, BudgetOverride> = { ...(prev?.monthOverrides ?? {}) };
    if (drop) delete o[drop];
    // simpan 12 siklus terbaru saja
    const keys = Object.keys(o).sort().slice(-12);
    const out: Record<string, BudgetOverride> = {};
    for (const k of keys) out[k] = o[k];
    return keys.length ? out : undefined;
  };

  if (input.effectiveScope === "this_month_only") {
    // Aturan dasar tidak berubah; hanya siklus berjalan yang mendapat aturan khusus.
    const base: BudgetConfig =
      prev ?? {
        id: budgetConfigId(ctx.userId),
        userId: ctx.userId,
        monthlyBudget: ctx.fallback.monthlyBudget,
        mandatorySavingsTarget: ctx.fallback.mandatorySavingsTarget,
        cycleStartDay: ctx.fallback.cycleStartDay,
        incomeMode: ctx.fallback.incomeMode ?? "monthly",
        rolloverPolicy: input.rolloverPolicy,
        effectiveScope: "current_month",
        effectiveFromCycle: active.cycleKey,
        updatedAt: ctx.nowIso,
        updatedBy: ctx.byId,
      };
    const override: BudgetOverride = {
      monthlyBudget: Math.round(input.monthlyBudget),
      mandatorySavingsTarget: Math.round(input.mandatorySavingsTarget),
      incomeMode: mode,
      ...(weekly > 0 ? { weeklyAmount: weekly } : {}),
    };
    const merged = { ...(prev?.monthOverrides ?? {}), [active.cycleKey]: override };
    const keys = Object.keys(merged).sort().slice(-12);
    const monthOverrides: Record<string, BudgetOverride> = {};
    for (const k of keys) monthOverrides[k] = merged[k];
    return { ...base, monthOverrides, updatedAt: ctx.nowIso, updatedBy: ctx.byId };
  }

  const effectiveFromCycle =
    input.effectiveScope === "current_month" ? cycleKeyOf(ctx.today, day) : nextCycleKey(active.cycleKey);
  const carried = keepOverrides(input.effectiveScope === "current_month" ? active.cycleKey : undefined);
  return {
    id: budgetConfigId(ctx.userId),
    userId: ctx.userId,
    monthlyBudget: Math.round(input.monthlyBudget),
    mandatorySavingsTarget: Math.round(input.mandatorySavingsTarget),
    cycleStartDay: day,
    incomeMode: mode,
    ...(weekly > 0 ? { weeklyAmount: weekly } : {}),
    rolloverPolicy: input.rolloverPolicy,
    effectiveScope: input.effectiveScope,
    effectiveFromCycle,
    previous: input.effectiveScope === "next_month" ? previous : undefined,
    ...(carried ? { monthOverrides: carried } : {}),
    updatedAt: ctx.nowIso,
    updatedBy: ctx.byId,
  };
}

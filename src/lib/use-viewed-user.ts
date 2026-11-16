"use client";

/**
 * Profil anak/user yang sedang "dilihat" + laporan Inspektur Saku-nya. Dipakai halaman-halaman ruang Kas dan Portal
 * supaya tiap halaman tidak mengulang logika pemilihan profil dan perhitungan laporan.
 */
import { useMemo } from "react";
import { useBukuDompetStore } from "@/store/useBukuDompetStore";
import { pickViewedChild } from "@/lib/active-child";
import { localDateStr } from "@/lib/dates";
import { analyzeSpendingDetective, getLevelFromXp, type SpendingDetectiveReport, type TransactionRecord } from "@/lib/spending-detective";
import { getSpeciesInfo } from "@/components/illustrations/PetAvatarSystem";
import type { InspectorSakuMood } from "@/components/illustrations/DetectiveAndStoryAssets";

export function owlMoodOf(report: SpendingDetectiveReport, isProud: boolean): InspectorSakuMood {
  if (isProud) return "proud";
  if (report.walletStatus === "BENGKAK") return "danger_siren";
  if (report.walletStatus === "WASPADA" || report.walletStatus === "PENTING_TERDETEKSI") return "warning";
  return "safe";
}

export function useViewedUser() {
  const currentRole = useBukuDompetStore((s) => s.currentRole);
  const activeProfileId = useBukuDompetStore((s) => s.activeProfileId);
  const monitoredUserId = useBukuDompetStore((s) => s.monitoredUserId);
  const profiles = useBukuDompetStore((s) => s.profiles);
  const transactions = useBukuDompetStore((s) => s.transactions);
  const isProudComboActive = useBukuDompetStore((s) => s.isProudComboActive);

  const profile = pickViewedChild({ currentRole, activeProfileId, monitoredUserId, profiles });
  const isKid = profile.role === "schoolchild";
  const isOwner = currentRole === "user" || currentRole === "schoolchild";
  const petName = profile.petCustomName || getSpeciesInfo(profile.activeSpecies || "chubby_cat").defaultName;

  const userTransactions = useMemo(() => transactions.filter((t: TransactionRecord) => t.user_id === profile.id), [transactions, profile.id]);

  const today = localDateStr(); // laporan harus dihitung ulang saat hari berganti
  const report = useMemo(
    () =>
      analyzeSpendingDetective({
        transactions: userTransactions,
        monthlyBudgetTarget: profile.monthly_budget_target,
        monthlySavingTarget: profile.monthly_saving_target,
        userLevel: getLevelFromXp(profile.xp).level,
        currentStage: profile.currentStage || 1,
        petCustomName: petName,
        isProudComboActive,
        referenceDateStr: today,
        weeklyIncome: profile.weekly_income_amount,
      }),
    [today, userTransactions, profile.monthly_budget_target, profile.monthly_saving_target, profile.weekly_income_amount, profile.xp, profile.currentStage, petName, isProudComboActive]
  );

  return { profile, isKid, isOwner, petName, userTransactions, report, owlMood: owlMoodOf(report, isProudComboActive), isProudComboActive };
}

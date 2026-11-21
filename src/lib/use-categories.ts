"use client";

import { useMemo } from "react";
import { useFinanceStore } from "@/store/useFinanceStore";
import { categoriesFor, categoryOwners, hiddenDefaults, type CategoryKind, type CategoryOption } from "@/lib/finance/categories";
import type { SubWallet } from "@/lib/finance/types";

export interface UserCategories {
  expense: CategoryOption[];
  income: CategoryOption[];
  hiddenExpense: CategoryOption[];
  hiddenIncome: CategoryOption[];
  /** kategori → dompet yang memegangnya, per jenis. */
  owners: Record<CategoryKind, Map<string, SubWallet>>;
  /** Dompet yang bisa dihubungkan ke kategori (bukan brankas / hibah / arsip). */
  linkable: SubWallet[];
  of: (kind: CategoryKind) => CategoryOption[];
}

/** Kategori milik pengguna beserta dompet yang memegang tiap kategori. */
export function useUserCategories(userId: string | undefined): UserCategories {
  const sets = useFinanceStore((s) => s.categorySets);
  const wallets = useFinanceStore((s) => s.subWallets);
  return useMemo(() => {
    const set = sets.find((c) => c.userId === userId);
    const expense = categoriesFor(set, "expense");
    const income = categoriesFor(set, "income");
    const uid = userId ?? "";
    return {
      expense,
      income,
      hiddenExpense: hiddenDefaults(set, "expense"),
      hiddenIncome: hiddenDefaults(set, "income"),
      owners: { expense: categoryOwners(wallets, uid, "expense"), income: categoryOwners(wallets, uid, "income") },
      linkable: wallets.filter((w) => w.userId === uid && !w.archived && w.type !== "savings" && w.type !== "grant"),
      of: (kind: CategoryKind) => (kind === "expense" ? expense : income),
    };
  }, [sets, wallets, userId]);
}

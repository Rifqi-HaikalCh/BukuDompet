/**
 * Ringkasan keuangan satu anak pada satu tanggal — satu fungsi murni yang dipakai Beranda, Dompet, Supervisor
 * dan aksi store, sehingga semua layar menampilkan angka yang sama.
 */
import { activeBudgetAt, defaultBudgetFor, unlockedBudget, type ActiveBudget } from "./budget";
import { cycleBounds, type CycleBounds } from "./cycle";
import { diffDaysStr } from "../dates";
import { carriedOverBalance } from "./closing";
import { safeToSpendToday, friendDebtTotal } from "./habits";
import { cycleTotals, type CycleTotals } from "./ledger";
import { FOOD_WALLET_KEY, monthlyCashOf, totalAllocated, unallocatedCash, walletBalance, walletSpent } from "./wallets";
import type { BudgetConfig, FinTx, MonthlyClosing, SubWallet } from "./types";

export interface WalletView extends SubWallet {
  spent: number;
  balance: number;
}

export interface FinanceContext {
  budget: ActiveBudget;
  cycle: CycleBounds;
  totals: CycleTotals;
  carriedOver: number;
  /** Uang yang sudah tersedia sekarang (mode mingguan: baru yang sudah "terbuka"). */
  monthlyCash: number;
  /** Uang bulanan penuh (seluruh anggaran/pemasukan), dipakai tutup buku. */
  monthlyCashFull: number;
  /** Anggaran yang sudah terbuka sampai hari ini (= anggaran penuh pada mode bulanan). */
  unlockedBudget: number;
  /** Tabungan wajib yang sudah berlaku sampai hari ini (dibagi seimbang mengikuti uang yang terbuka). */
  mandatoryNow: number;
  allocated: number;
  unallocated: number;
  wallets: WalletView[];
  grantWallets: WalletView[];
  vault?: WalletView;
  foodBalance: number | null;
  safeToSpend: number | null;
  friendDebt: number;
  /** Total pengeluaran pribadi siklus ini dibanding anggaran (0..n). */
  burnRatio: number;
}

export function buildFinanceContext(i: {
  userId: string;
  today: string;
  config?: BudgetConfig;
  profile: { monthly_budget_target?: number; monthly_saving_target?: number };
  txs: readonly FinTx[];
  wallets: readonly SubWallet[];
  closings: readonly MonthlyClosing[];
}): FinanceContext {
  const mine = i.wallets.filter((w) => w.userId === i.userId && !w.archived);
  const budget = activeBudgetAt(i.config, i.today, defaultBudgetFor(i.profile));
  const cycle = cycleBounds(i.today, budget.cycleStartDay);
  const range = { start: cycle.start, end: cycle.end };
  const totals = cycleTotals(i.txs, i.userId, range, mine);
  const carriedOver = carriedOverBalance(i.closings, i.userId, cycle.key);
  const unlocked = unlockedBudget(budget, diffDaysStr(cycle.start, i.today));
  const mandatoryNow = budget.monthlyBudget > 0 ? Math.round((budget.mandatorySavingsTarget * unlocked) / budget.monthlyBudget) : budget.mandatorySavingsTarget;
  const monthlyCash = monthlyCashOf({ monthlyBudget: unlocked, incomeInCycle: totals.income, carriedOver });
  const monthlyCashFull = monthlyCashOf({ monthlyBudget: budget.monthlyBudget, incomeInCycle: totals.income, carriedOver });
  const view = (w: SubWallet): WalletView => ({ ...w, spent: walletSpent(w, i.txs, range), balance: walletBalance(w, i.txs, range) });
  const wallets = mine.filter((w) => w.type !== "grant").map(view);
  const food = wallets.find((w) => w.key === FOOD_WALLET_KEY);
  return {
    budget,
    cycle,
    totals,
    carriedOver,
    monthlyCash,
    monthlyCashFull,
    unlockedBudget: unlocked,
    mandatoryNow,
    allocated: totalAllocated(mine, cycle.key),
    unallocated: unallocatedCash({ monthlyCash, mandatorySavingsTarget: mandatoryNow, wallets: mine, cycleKey: cycle.key }),
    wallets,
    grantWallets: mine.filter((w) => w.type === "grant").map(view),
    vault: wallets.find((w) => w.type === "savings"),
    foodBalance: food ? food.balance : null,
    safeToSpend: safeToSpendToday({ foodWalletBalance: food ? food.balance : null, daysLeft: cycle.daysLeft }),
    friendDebt: friendDebtTotal(i.txs, i.userId),
    burnRatio: budget.monthlyBudget > 0 ? totals.ownSpent / budget.monthlyBudget : 0,
  };
}

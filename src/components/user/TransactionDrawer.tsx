"use client";

/**
 * Modal "Catat Jurnal Kas" (V5.8).
 *  - Kategori diketik atau dipilih dari daftar (combobox). Rekomendasi mengikuti teks yang diketik, dan nama barang
 *    ikut menebak kategori ("Grab" → Transportasi) selama kategori baris itu belum dipilih manual.
 *  - Kategori TERHUBUNG ke dompet, jadi tidak ada lagi langkah memilih dompet: pengeluaran otomatis memotong dompet
 *    pemegang kategorinya, pemasukan otomatis dibagikan ke dompet pemegang kategori pemasukannya.
 *  - Jurnal Rinci: tiap barang punya kategori; struk beda kategori dipecah per kategori (poin tetap dinilai sekali).
 *  - Kak Lumi (pemandu Games) mencatat setiap kali isian berubah, menegur bila ada yang belum lengkap, dan
 *    memberi ucapan saat kas tersimpan.
 */
import { GroupedNumberInput } from "@/components/ui/MoneyInput";
import { ChipScroller } from "@/components/ui/ChipScroller";
import { CategoryCombobox } from "@/components/ui/CategoryCombobox";
import { GlyphInline } from "@/components/illustrations/GlyphIcons";
import React, { useState, useMemo, useEffect, useRef } from "react";
import { Drawer } from "vaul";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Trash2, X } from "@/components/illustrations/UiGlyphs";
import { useBukuDompetStore } from "@/store/useBukuDompetStore";
import { useFinanceStore } from "@/store/useFinanceStore";
import { useEnsureWallets, useFinanceContext } from "@/lib/use-finance";
import { useUserCategories } from "@/lib/use-categories";
import { categoryInfo, suggestCategoryForItem, type CategoryKind } from "@/lib/finance/categories";
import { needsCoolingOff } from "@/lib/finance/habits";
import { grantWalletForCategory } from "@/lib/finance/grants";
import { CoolingOffPanel, ReimbursableToggle, ShortBalancePanel } from "@/components/user/SpendGuards";
import { NewCategoryForm } from "@/components/wallet/CategorySheets";
import { notify } from "@/lib/notify";
import { pickViewedChild } from "@/lib/active-child";
import { addDaysStr, diffDaysStr, localDateStr, longDateLabel, parseLocalDate } from "@/lib/dates";
import { earliestBackdate, resolveRecordDate } from "@/lib/transaction-rules";
import { MiniDatePicker } from "@/components/ui/MiniDatePicker";
import { validateItemizedCombo } from "@/lib/spending-detective";
import { CozyIcon } from "@/components/illustrations/CozyIcons";
import { ReceiptPrinterScene, type ReceiptLine } from "@/components/illustrations/ReceiptPrinterScene";
import { LumiScribe, type ScribeMood } from "@/components/illustrations/LumiScribe";
import { TactileButton, formatRupiah } from "@/components/ui/CozyPrimitives";
import { soundEffects, fireCozyConfetti } from "@/lib/sound-effects";
import { cn, formatCompactRupiah } from "@/lib/utils";
import { useFamilyStore } from "@/store/useFamilyStore";
import { SavingSourcePicker } from "@/components/user/SavingSourcePicker";
import { checkOddAmount } from "@/lib/finance/amount-sanity";
import { TutorialTour } from "@/components/tutorial/TutorialTour";

const QUICK_PRICE_CHIPS = [2000, 5000, 10000, 15000, 25000];
const ITEM_PLACEHOLDERS = ["cth: Nasi Goreng", "cth: Es Teh Manis", "cth: Ojek ke kampus", "cth: Fotokopi"];

type Row = { key: string; item_name: string; quantity: number; unit_price: number; category: string; catTouched: boolean };
type Group = { category: string; need_or_want: "need" | "want"; rows: Row[]; total: number };
type OddAsk = { target: string; text: string; suggestion?: number; rowKey?: string };
type Issue =
  | { kind: "price" | "name"; rowKey: string; text: string }
  | { kind: "empty" | "amount" | "category" | "goal" | "source"; rowKey?: string; text: string }
  | { kind: "wallet"; category: string; text: string };

let rowSeq = 0;
const newRow = (category: string): Row => ({ key: `row-${Date.now()}-${rowSeq++}`, item_name: "", quantity: 1, unit_price: 0, category, catTouched: false });

/** Modal "Catat Jurnal Kas" (pintasan dari menu dan tombol +). Isinya sama dengan bagian Catat Kas di Jurnal Kas. */
export function TransactionDrawer() {
  const open = useBukuDompetStore((s) => s.isTransactionDrawerOpen);
  const date = useBukuDompetStore((s) => s.transactionDrawerDate);
  const setOpen = useBukuDompetStore((s) => s.setTransactionDrawerOpen);
  const { activeProfileId, currentRole, monitoredUserId, profiles } = useBukuDompetStore();
  const who = pickViewedChild({ currentRole, activeProfileId, monitoredUserId, profiles });
  return (
    <Drawer.Root open={open} onOpenChange={(o) => setOpen(o)}>
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 bg-[#3D352E]/50 z-50 backdrop-blur-[2px]" />
        <Drawer.Content
          className={cn(
            "bg-[#FFFDF9] border-2 border-[#E6DFD2] border-b-[5px] border-b-[#D4C9B4] z-50 flex flex-col focus:outline-none",
            "fixed bottom-0 left-0 right-0 rounded-t-[32px] max-h-[92dvh]",
            "md:inset-x-auto md:left-1/2 md:top-1/2 md:bottom-auto md:-translate-x-1/2 md:-translate-y-1/2 md:after:hidden! md:w-[94vw] md:max-w-3xl md:rounded-3xl md:max-h-[88dvh] md:shadow-2xl"
          )}
        >
          <div className="md:hidden mx-auto w-14 h-2 rounded-full bg-[#D4C9B4] my-2.5 shrink-0" />
          <div className="px-4 sm:px-6 py-3 border-b-2 border-[#E6DFD2] flex items-center justify-between gap-2 shrink-0 bg-white md:rounded-t-3xl">
            <div className="flex items-center gap-2.5 min-w-0">
              <CozyIcon name="plus_record" size={28} className="shrink-0" />
              <div className="min-w-0">
                <Drawer.Title className="font-display text-lg font-extrabold text-[#3D352E] leading-snug truncate">Catat Jurnal Kas</Drawer.Title>
                <Drawer.Description className="text-xs font-bold text-[#7A6E65] leading-snug truncate">untuk {who.display_name}</Drawer.Description>
              </div>
            </div>
            <button
              type="button"
              aria-label="Tutup"
              onClick={() => setOpen(false)}
              className="p-2 rounded-2xl border-2 border-[#E6DFD2] border-b-[3px] border-b-[#D4C9B4] bg-[#F7F3EB] hover:bg-[#EFE9DC] transition-colors cursor-pointer shrink-0"
            >
              <X className="w-4 h-4 text-[#3D352E]" />
            </button>
          </div>
          <CashEntryForm variant="modal" active={open} initialDate={date} onDone={() => setOpen(false)} />
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}

/**
 * Formulir Catat Kas. `variant="inline"` dipakai langsung di halaman Jurnal Kas (bukan modal): setelah tersimpan,
 * formulir dikosongkan dan siap untuk catatan berikutnya.
 */
export function CashEntryForm({
  variant,
  active = true,
  initialDate = null,
  onDone,
  onSaved,
  onDateChange,
}: {
  variant: "modal" | "inline";
  active?: boolean;
  initialDate?: string | null;
  /** Dipanggil saat formulir ingin ditutup (modal) atau berpindah halaman. */
  onDone?: () => void;
  /** Dipanggil setelah catatan tersimpan. */
  onSaved?: () => void;
  /** Dipanggil setiap tanggal catatan berganti (YYYY-MM-DD), mis. untuk Riwayat Kas di bawah formulir. */
  onDateChange?: (date: string) => void;
}) {
  const inline = variant === "inline";
  const {
    activeProfileId,
    currentRole,
    monitoredUserId,
    profiles,
    addTransaction,
  } = useBukuDompetStore();

  const userProfile = pickViewedChild({ currentRole, activeProfileId, monitoredUserId, profiles });

  const isCashbookUser = userProfile.role !== "schoolchild";
  useEnsureWallets(userProfile.id, isCashbookUser);
  const fin = useFinanceContext(isCashbookUser ? userProfile.id : undefined);
  const cats = useUserCategories(userProfile.id);
  const addWishlist = useFinanceStore((s) => s.addWishlist);
  const checkSpend = useFinanceStore((s) => s.checkSpend);
  const transferBalance = useFinanceStore((s) => s.transferBalance);
  const autoSplit = useFinanceStore((s) => s.autoSplit);
  const linkCategoryToWallet = useFinanceStore((s) => s.linkCategoryToWallet);
  const allocateUpTo = useFinanceStore((s) => s.allocateUpTo);
  const [isReimbursable, setIsReimbursable] = useState<boolean>(false);
  const [guard, setGuard] = useState<"cooling" | "short" | null>(null);
  const [guardMsg, setGuardMsg] = useState<string | null>(null);
  const [shortTarget, setShortTarget] = useState<{ walletId: string; shortBy: number } | null>(null);

  const [txType, setTxType] = useState<"expense" | "income" | "saving">("expense");
  const kind: CategoryKind = txType === "income" ? "income" : "expense";
  const isSaving = txType === "saving";

  /* ── Nabung ke celengan (V5.9, pengguna kas): dana diambil dari jatah tabungan atau saldo dompet ── */
  const allGoals = useFamilyStore((s) => s.goals);
  const goals = useMemo(() => allGoals.filter((g) => g.userId === userProfile.id && !g.completedAt), [allGoals, userProfile.id]);
  const [goalId, setGoalId] = useState<string | null>(null);
  const [savingSource, setSavingSource] = useState<string | null>(null);
  const saveToGoal = useFinanceStore((s) => s.saveToGoal);
  const pickedGoal = goals.find((g) => g.id === goalId) ?? goals[0];
  const defaultCat = (k: CategoryKind) => cats.of(k)[0]?.name ?? "Lainnya";

  /* ── Tanggal (V5.7) ── */
  const todayStr = localDateStr();
  const [txDate, setTxDate] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const pickedDate = resolveRecordDate(txDate ?? undefined, todayStr);
  const isBackdated = pickedDate.backdated;
  const dateInCurrentCycle = !fin || (pickedDate.date >= fin.cycle.start && pickedDate.date <= fin.cycle.end);
  const useWallet = !isBackdated || dateInCurrentCycle;
  const minDate = earliestBackdate(todayStr);
  const dateObj = parseLocalDate(pickedDate.date);
  const daysAgo = diffDaysStr(pickedDate.date, todayStr);
  const dateRelative = daysAgo <= 0 ? "Hari ini" : daysAgo === 1 ? "Kemarin" : dateObj.toLocaleDateString("id-ID", { weekday: "short", day: "numeric", month: "short" });

  useEffect(() => {
    onDateChange?.(pickedDate.date);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pickedDate.date]);

  const [inputMode, setInputMode] = useState<"detailed" | "quick">("detailed");
  const [category, setCategory] = useState<string>(() => defaultCat("expense"));
  const [customTitle, setCustomTitle] = useState<string>("");
  const [quickAmount, setQuickAmount] = useState<string>("");
  const [rows, setRows] = useState<Row[]>(() => [newRow(defaultCat("expense")), newRow(defaultCat("expense"))]);
  const [activeKey, setActiveKey] = useState<string>("");
  const [creating, setCreating] = useState<{ name: string; rowKey?: string } | null>(null);
  const activeIdx = Math.max(0, rows.findIndex((r) => r.key === activeKey));
  const isDetailed = txType === "expense" && inputMode === "detailed";

  /* ── Kak Lumi: menulis tiap ada isian, menegur saat belum lengkap, bersorak saat tersimpan ── */
  const [writing, setWriting] = useState(false);
  const writeTimer = useRef<number | undefined>(undefined);
  const [issue, setIssue] = useState<Issue | null>(null);
  const [lumiBurst, setLumiBurst] = useState(0);
  const [done, setDone] = useState<string | null>(null);
  const scribble = () => {
    setWriting(true);
    window.clearTimeout(writeTimer.current);
    writeTimer.current = window.setTimeout(() => setWriting(false), 900);
  };
  useEffect(() => () => window.clearTimeout(writeTimer.current), []);

  const resetGuards = () => {
    setGuard(null);
    setGuardMsg(null);
    setShortTarget(null);
  };
  /** Setiap isian berubah: Kak Lumi menulis, teguran lama dihapus. */
  const touched = () => {
    scribble();
    resetGuards();
    setIssue(null);
  };

  const resetForm = () => {
    setCustomTitle("");
    setQuickAmount("");
    setRows([newRow(defaultCat("expense")), newRow(defaultCat("expense"))]);
    setActiveKey("");
    setIsReimbursable(false);
    setTxDate(null);
    setIssue(null);
    setCreating(null);
    setDone(null);
    resetGuards();
  };

  useEffect(() => {
    if (!active) {
      if (done) resetForm();
      return;
    }
    setTxDate(initialDate && initialDate < todayStr ? initialDate : null);
    setPickerOpen(false);
    setDone(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, initialDate]);

  const stepDate = (delta: number) => {
    const next = addDaysStr(pickedDate.date, delta);
    if (next < minDate || next > todayStr) return;
    soundEffects.tactileClick();
    setTxDate(next >= todayStr ? null : next);
    touched();
  };

  /* ── Kategori & dompet ── */
  const options = cats.of(kind);
  const meta = (name: string) => options.find((o) => o.name === name) ?? categoryInfo(undefined, name);
  const hasWallets = cats.linkable.length > 0;
  const needsWallet = txType === "expense" && isCashbookUser && hasWallets && useWallet;
  const grantRequests = useFinanceStore((s) => s.grantRequests);
  /** Nominal yang akan dibayar untuk sebuah kategori pada isian saat ini. */
  const amountFor = (cat: string) => (isDetailed ? groups.find((g) => g.category === cat)?.total ?? 0 : cat === category ? finalTotal : 0);
  const grantWalletFor = (cat: string) =>
    isCashbookUser && useWallet && fin
      ? grantWalletForCategory({ wallets: fin.grantWallets, grants: grantRequests, userId: userProfile.id, category: cat, amount: amountFor(cat) })
      : undefined;
  const walletFor = (cat: string, k: CategoryKind = kind) => (k === "expense" && txType === "expense" ? grantWalletFor(cat) : undefined) ?? cats.owners[k].get(cat);

  /* ── Struk rinci ── */
  const filledRows = useMemo(() => rows.filter((r) => Number(r.unit_price) > 0), [rows]);
  const itemizedTotal = useMemo(() => filledRows.reduce((s, r) => s + (Number(r.quantity) || 1) * (Number(r.unit_price) || 0), 0), [filledRows]);
  const groups: Group[] = useMemo(() => {
    const map = new Map<string, Group>();
    for (const r of filledRows) {
      const g = map.get(r.category) ?? { category: r.category, need_or_want: (meta(r.category).group === "need" ? "need" : "want") as "need" | "want", rows: [], total: 0 };
      g.rows.push(r);
      g.total += (Number(r.quantity) || 1) * (Number(r.unit_price) || 0);
      map.set(r.category, g);
    }
    return [...map.values()];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filledRows, options]);

  const comboStatus = useMemo(() => {
    if (!isDetailed) return { isValidCombo: false, validItemsCount: 0, pointsPreview: 5, xpPreview: 10 };
    return validateItemizedCombo(rows);
  }, [rows, isDetailed]);
  const prevValidCountRef = useRef<number>(comboStatus.validItemsCount);
  useEffect(() => {
    if (comboStatus.validItemsCount > prevValidCountRef.current) soundEffects.comboStepNote(comboStatus.validItemsCount);
    prevValidCountRef.current = comboStatus.validItemsCount;
  }, [comboStatus.validItemsCount]);

  const titleFor = (rs: Row[], fallback: string) => {
    const names = rs.map((r) => r.item_name.trim()).filter(Boolean);
    if (names.length === 0) return fallback;
    if (names.length <= 2) return names.join(" & ");
    return `${names[0]}, ${names[1]} (+${names.length - 2} lainnya)`;
  };

  const updateRow = (key: string, patch: Partial<Row>) => {
    setActiveKey(key);
    setRows((prev) =>
      prev.map((r) => {
        if (r.key !== key) return r;
        const next = { ...r, ...patch };
        // nama barang menebak kategori selama kategori baris ini belum dipilih sendiri
        if (patch.item_name !== undefined && !r.catTouched) {
          const guess = suggestCategoryForItem(patch.item_name, options);
          if (guess) next.category = guess;
        }
        return next;
      })
    );
    touched();
  };
  const handleAddRow = () => {
    soundEffects.tactileClick();
    const row = newRow(rows[rows.length - 1]?.category ?? defaultCat("expense"));
    setRows((prev) => [...prev, row]);
    setActiveKey(row.key);
    touched();
  };
  const handleRemoveRow = (key: string) => {
    soundEffects.tactileClick();
    setRows((prev) => (prev.length <= 1 ? prev : prev.filter((r) => r.key !== key)));
    touched();
  };
  const addChip = (chip: number) => {
    soundEffects.tactileClick();
    if (isDetailed) {
      const target = rows[activeIdx];
      if (target) updateRow(target.key, { unit_price: (Number(target.unit_price) || 0) + chip });
    } else {
      const curr = Number(quickAmount.replace(/\D/g, "")) || 0;
      setQuickAmount(String(curr + chip));
      touched();
    }
  };

  const finalTotal = isDetailed ? itemizedTotal : Number(quickAmount.replace(/\D/g, "")) || 0;
  const primaryCategory = isDetailed ? groups[0]?.category ?? rows[0]?.category ?? category : category;

  /** Rencana catatan yang akan disimpan: satu per kategori (rinci) atau satu catatan (biasa/pemasukan). */
  const plan = (): { category: string; need_or_want: "need" | "want" | "income"; total: number; title: string; rows?: Row[] }[] => {
    if (isDetailed) {
      return groups.map((g) => ({ category: g.category, need_or_want: g.need_or_want, total: g.total, title: titleFor(g.rows, g.category), rows: g.rows }));
    }
    const m = meta(category);
    return [{ category, need_or_want: txType === "income" ? "income" : m.group === "need" ? "need" : "want", total: finalTotal, title: customTitle.trim() || category }];
  };

  /** Syarat isian. Urutan teguran: harga kosong → nama kosong → belum ada barang → kategori → dompet. */
  const findIssue = (): Issue | null => {
    if (isSaving) {
      if (!pickedGoal) return { kind: "goal", text: "Kamu belum punya celengan. Buat dulu celengan impianmu ya!" };
      if (!(finalTotal > 0)) return { kind: "amount", text: "Mau nabung berapa? Tulis nominalnya dulu." };
      if (isBackdated) return { kind: "amount", text: "Setoran celengan dicatat untuk hari ini. Kembalikan tanggalnya ke Hari ini ya." };
      if (!savingSource) return { kind: "source", text: "Uangnya diambil dari mana? Pilih jatah tabungan atau salah satu dompet." };
      return null;
    }
    if (isDetailed) {
      for (const r of rows) {
        const name = r.item_name.trim();
        if (name && !(Number(r.unit_price) > 0)) return { kind: "price", rowKey: r.key, text: `Harga "${name}" belum diisi. Berapa harganya?` };
        if (!name && Number(r.unit_price) > 0) return { kind: "name", rowKey: r.key, text: `Barang seharga ${formatRupiah(Number(r.unit_price))} belum ada namanya. Beli apa?` };
      }
      if (filledRows.length === 0) return { kind: "empty", rowKey: rows[0]?.key, text: "Belum ada barang. Tulis nama dan harga barang pertamamu ya!" };
      const unknown = filledRows.find((r) => !options.some((o) => o.name === r.category));
      if (unknown) return { kind: "category", rowKey: unknown.key, text: `Kategori "${unknown.category}" sudah tidak ada. Pilih kategori lain ya.` };
    } else {
      if (!(finalTotal > 0)) return { kind: "amount", text: txType === "income" ? "Nominal uang masuknya belum diisi. Berapa yang kamu terima?" : "Nominalnya belum diisi. Berapa yang kamu keluarkan?" };
      if (!options.some((o) => o.name === category)) return { kind: "category", text: "Kategorinya belum dipilih. Ketik atau pilih dari daftar ya." };
    }
    if (needsWallet) {
      const cat = plan().map((p) => p.category).find((c) => !walletFor(c, "expense"));
      if (cat) return { kind: "wallet", category: cat, text: `"${cat}" belum punya dompet. Pilih sekali saja, berikutnya otomatis:` };
    }
    return null;
  };

  const raise = (i: Issue) => {
    setIssue(i);
    setLumiBurst((k) => k + 1);
    soundEffects.detectiveBuzz();
    if ("rowKey" in i && i.rowKey) {
      setActiveKey(i.rowKey);
      const field = i.kind === "price" ? "price" : i.kind === "category" ? "cat" : "name";
      window.setTimeout(() => document.getElementById(`tx-${field}-${i.rowKey}`)?.focus(), 60);
    } else if (i.kind === "amount") {
      window.setTimeout(() => document.getElementById("tx-quick-amount")?.focus(), 60);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (done) return;
    commit(false);
  };

  /**
   * V6.0 — nominal janggal (mis. Rp2 atau melebihi seluruh uang bulanan): Kak Lumi menyorot kolomnya dan minta
   * konfirmasi dulu. Dicek per harga barang (mode rinci) lalu totalnya.
   */
  const findOdd = (): OddAsk | null => {
    const kind = isSaving ? "saving" : txType === "income" ? "income" : "expense";
    if (isDetailed) {
      for (const r of filledRows) {
        const o = checkOddAmount(Number(r.unit_price), { kind: "expense", label: `"${r.item_name.trim() || "barang"}"` });
        if (o) return { target: `#tx-price-${r.key}`, text: o.message, suggestion: o.suggestion, rowKey: r.key };
      }
    }
    const o = checkOddAmount(finalTotal, { kind, monthlyBudget: kind === "expense" ? fin?.budget.monthlyBudget : undefined });
    if (!o || (isDetailed && o.reason !== "over_budget")) return null;
    return { target: isDetailed ? '[data-tour="cash-form"]' : "#tx-quick-amount", text: o.message, suggestion: isDetailed ? undefined : o.suggestion };
  };
  const [oddAsk, setOddAsk] = useState<OddAsk | null>(null);
  const applyOdd = (a: OddAsk) => {
    if (a.suggestion === undefined) return;
    const v = Math.round(a.suggestion);
    if (a.rowKey) updateRow(a.rowKey, { unit_price: v });
    else setQuickAmount(String(v));
  };

  const commit = (skipCooling: boolean, oddChecked = false) => {
    const problem = findIssue();
    if (problem) return raise(problem);
    if (!oddChecked) {
      const odd = findOdd();
      if (odd) {
        soundEffects.detectiveBuzz();
        setOddAsk(odd);
        return;
      }
    }
    if (isSaving) {
      const r = saveToGoal({ userId: userProfile.id, goalId: pickedGoal!.id, amount: finalTotal, source: savingSource! });
      if (!r.success) return raise({ kind: "source", text: r.message });
      soundEffects.coinChime();
      fireCozyConfetti(r.completed ? "combo" : "normal");
      setIssue(null);
      setLumiBurst((k) => k + 1);
      setDone(r.completed ? `Celengan "${pickedGoal!.name}" penuh! Impianmu tercapai!` : `Masuk celengan ${formatRupiah(finalTotal)}! ${r.message}`);
      onSaved?.();
      window.setTimeout(() => {
        if (!inline) onDone?.();
        resetForm();
      }, inline ? 2200 : 1700);
      return;
    }
    const parts = plan().filter((p) => p.total > 0);
    if (parts.length === 0) return;

    if (txType === "expense" && isCashbookUser && fin && hasWallets && useWallet) {
      // 1) keinginan besar: tawarkan masa tunggu 48 jam (tidak relevan untuk uang yang sudah terlanjur dipakai)
      const wantTotal = parts.filter((p) => p.need_or_want === "want").reduce((s, p) => s + p.total, 0);
      if (!isBackdated && !skipCooling && needsCoolingOff({ type: "expense", need_or_want: "want", amount: wantTotal })) {
        setGuardMsg(null);
        setGuard("cooling");
        return;
      }
      // 2) saldo tiap dompet yang dipakai harus cukup (dijumlah per dompet)
      const perWallet = new Map<string, { amount: number; category: string }>();
      for (const p of parts) {
        const wid = walletFor(p.category, "expense")?.id ?? "";
        const cur = perWallet.get(wid);
        perWallet.set(wid, { amount: (cur?.amount ?? 0) + p.total, category: cur?.category ?? p.category });
      }
      for (const [wid, { amount, category: cat }] of perWallet) {
        const chk = checkSpend(userProfile.id, wid || undefined, amount, cat);
        if (!chk.ok) {
          if (chk.code === "insufficient") {
            setGuardMsg(null);
            setShortTarget({ walletId: wid, shortBy: Math.max(0, amount - chk.balance) });
            setGuard("short");
            setIssue({ kind: "empty", text: `Saldo ${walletFor(cat, "expense")?.name ?? "dompet"} kurang ${formatRupiah(Math.max(0, amount - chk.balance))}. Geser saldo dulu di bawah ya.` });
            setLumiBurst((k) => k + 1);
          } else {
            setGuard(null);
            setGuardMsg(chk.message);
          }
          return;
        }
      }
    }
    resetGuards();

    const receiptGroupId = parts.length > 1 ? `rcpt-${Date.now()}` : undefined;
    const comboItems = isDetailed ? rows.map(({ item_name, quantity, unit_price }) => ({ item_name, quantity, unit_price })) : undefined;
    let first: ReturnType<typeof addTransaction> | null = null;
    parts.forEach((p, i) => {
      const w = txType === "expense" && isCashbookUser && useWallet ? walletFor(p.category, "expense") : undefined;
      const res = addTransaction({
        type: txType,
        category: p.category,
        need_or_want: p.need_or_want,
        title: p.title,
        total_amount: p.total,
        ...(isBackdated ? { transaction_date: pickedDate.date } : {}),
        items: p.rows?.map(({ item_name, quantity, unit_price }) => ({ item_name: item_name.trim(), quantity, unit_price })),
        ...(i === 0 && comboItems ? { comboItems } : {}),
        ...(i > 0 ? { noReward: true } : {}),
        ...(receiptGroupId ? { receiptGroupId } : {}),
        ...(w
          ? {
              walletId: w.id,
              ...(isReimbursable ? { isReimbursable: true } : {}),
              ...(w.type === "grant" && w.linkedGrantId ? { linkedGrantId: w.linkedGrantId } : {}),
            }
          : {}),
      });
      if (i === 0) first = res;
    });
    const result = first as ReturnType<typeof addTransaction> | null;

    // Pemasukan berkategori yang terhubung ke dompet: langsung dibagikan ke dompet itu.
    let incomeNote = "";
    if (txType === "income" && isCashbookUser) {
      const w = walletFor(category, "income");
      if (w && useWallet) {
        const r = allocateUpTo(userProfile.id, w.id, finalTotal);
        incomeNote = r.allocated > 0 ? ` ${formatRupiah(r.allocated)} masuk ke ${w.name}.` : "";
      }
      notify.info("Menunggu konfirmasi Supervisor", `Saldo sudah naik, dan catatan masuk antrean konfirmasi.${incomeNote}`);
    }
    if (parts.length > 1) {
      notify.success(`Struk dipecah jadi ${parts.length} catatan`, parts.map((p) => `${p.category} ${formatRupiah(p.total)}`).join(" • "));
    }
    if (result?.backdated) {
      soundEffects.tactileClick();
      notify.success("Catatan tanggal lampau tersimpan", `Masuk ke buku kas ${longDateLabel(pickedDate.date)}. Tanpa poin, dan streak serta Peta Jalur tidak berubah.`);
    } else if (result?.isCombo) {
      soundEffects.comboFanfare();
      fireCozyConfetti("combo");
    } else {
      soundEffects.coinChime();
      fireCozyConfetti("normal");
    }

    // Kak Lumi menutup buku catatannya dulu, baru modal ditutup.
    const pts = result?.pointsEarned ?? 0;
    setIssue(null);
    setLumiBurst((k) => k + 1);
    setDone(
      txType === "income"
        ? `Tercatat! Uang masuk ${formatRupiah(finalTotal)}.${incomeNote}`
        : `Tercatat! ${formatRupiah(finalTotal)}${parts.length > 1 ? ` jadi ${parts.length} catatan` : ""}${pts > 0 ? `, +${pts} Poin untukmu` : ""}. Hebat!`
    );
    onSaved?.();
    window.setTimeout(() => {
      if (!inline) onDone?.();
      resetForm();
    }, inline ? 2200 : 1700);
  };

  const postpone = () => {
    const title = isDetailed ? titleFor(filledRows, primaryCategory) : customTitle.trim() || category;
    const res = addWishlist({ userId: userProfile.id, title, amount: finalTotal, category: primaryCategory, need_or_want: "want", walletId: walletFor(primaryCategory, "expense")?.id });
    if (res.success) {
      notify.success("Masuk Daftar Tunggu", "Pikirkan lagi 48 jam. Kalau batal beli setelah itu, kamu dapat bonus!");
      if (!inline) onDone?.();
      resetForm();
    } else notify.warn("Belum bisa ditunda", res.message);
  };

  /* ── Ilustrasi & ucapan Kak Lumi ── */
  const receiptLines: ReceiptLine[] = isSaving
    ? finalTotal > 0
      ? [{ key: "saving", label: `Celengan ${pickedGoal?.name ?? ""}`.trim(), amount: finalTotal, color: "#FF9EB5" }]
      : []
    : isDetailed
    ? filledRows.map((r, i) => ({ key: r.key, label: r.item_name.trim() || `Barang #${i + 1}`, amount: (Number(r.quantity) || 1) * Number(r.unit_price), color: meta(r.category).color }))
    : finalTotal > 0
    ? [{ key: "single", label: customTitle.trim() || category, amount: finalTotal, color: meta(category).color }]
    : [];
  const needMore = Math.max(0, 2 - comboStatus.validItemsCount);
  const hint = isSaving
    ? goals.length === 0
      ? "Belum ada celengan. Buat celengan impianmu dulu, nanti aku bantu isi!"
      : "Uang tabungan tidak muncul tiba-tiba: pilih dari jatah tabungan atau dompet mana."
    : isBackdated
    ? "Catatan tanggal lampau: uangnya tercatat, tanpa poin, streak tetap aman."
    : txType === "income"
    ? walletFor(category, "income")
      ? `Uang masuk "${category}" langsung kubagikan ke ${walletFor(category, "income")!.name}.`
      : "Uang masuk? Asyik! Tulis nominal dan sumbernya ya."
    : !isDetailed
    ? "Cukup tulis totalnya. Mau +10 Poin? Pakai mode Rinci."
    : groups.length > 1
    ? `Beda kategori? Aman, nanti kujadikan ${groups.length} catatan.`
    : comboStatus.isValidCombo
    ? "Rinci banget! Siap kucatat dengan +10 Poin."
    : needMore === 2
    ? "Tulis tiap barang yang kamu beli, aku yang catat!"
    : "Satu barang lagi untuk Jurnal Rinci +10 Poin!";
  const lumiMood: ScribeMood = done ? "yay" : issue ? (issue.kind === "wallet" ? "ask" : "oops") : writing ? "writing" : comboStatus.isValidCombo ? "wow" : "idle";
  const lumiText = done ?? issue?.text ?? hint;
  const pointsBadge = isBackdated ? 0 : comboStatus.pointsPreview;
  const shortWallet = shortTarget ? cats.linkable.find((w) => w.id === shortTarget.walletId) : undefined;
  const shortWalletView = shortWallet && fin ? fin.wallets.find((w) => w.id === shortWallet.id) ?? fin.grantWallets.find((w) => w.id === shortWallet.id) : undefined;
  const rowIssue = (key: string, k: Issue["kind"]) => issue && "rowKey" in issue && issue.rowKey === key && issue.kind === k;
  const spendWalletViews = fin?.wallets.filter((w) => w.type !== "savings") ?? [];

  const onCreateCategory = (name: string, rowKey?: string) => {
    soundEffects.tactileClick();
    setCreating({ name, rowKey });
  };
  const createdCategory = (name: string) => {
    if (creating?.rowKey) updateRow(creating.rowKey, { category: name, catTouched: true });
    else {
      setCategory(name);
      touched();
    }
    setCreating(null);
  };

  const newCategoryPanel = (
    <AnimatePresence initial={false}>
      {creating && (
        <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
          <div className="rounded-2xl border-2 border-dashed border-[#C3EFA4] bg-[#F7FFF0] p-3 space-y-2">
            <p className="font-display text-xs font-extrabold text-[#2E6F00]">Kategori {kind === "expense" ? "pengeluaran" : "pemasukan"} baru</p>
            <NewCategoryForm userId={userProfile.id} kind={kind} initialName={creating.name} onDone={createdCategory} onCancel={() => setCreating(null)} />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  return (
          <>
          <TutorialTour
            open={Boolean(oddAsk)}
            mode="alert"
            title="Kak Lumi mengecek"
            exitLabel="Perbaiki"
            finishLabel="Sudah benar"
            steps={
              oddAsk
                ? [
                    {
                      target: oddAsk.target,
                      title: "Nominalnya janggal nih",
                      text: oddAsk.text,
                      mood: "ask",
                      action:
                        oddAsk.suggestion !== undefined
                          ? {
                              label: `Ganti jadi ${formatRupiah(Math.round(oddAsk.suggestion))}`,
                              onClick: () => {
                                applyOdd(oddAsk);
                                setOddAsk(null);
                              },
                            }
                          : undefined,
                    },
                  ]
                : []
            }
            onExit={() => {
              const a = oddAsk;
              setOddAsk(null);
              if (a) window.setTimeout(() => (document.querySelector(a.target.startsWith("#") ? a.target : "#tx-quick-amount") as HTMLElement | null)?.focus(), 80);
            }}
            onFinish={() => {
              setOddAsk(null);
              commit(false, true);
            }}
          />
          <form
            onSubmit={handleSubmit}
            noValidate
            data-tour="cash-form"
            className={cn("flex flex-col min-w-0", inline ? "rounded-3xl bg-[#FFFDF9] border-2 border-[#E6DFD2] border-b-[5px] border-b-[#D4C9B4]" : "flex-1 min-h-0")}
          >
            <div className={cn("min-w-0", inline ? "p-3 sm:p-5" : "p-4 sm:p-6 overflow-y-auto overscroll-contain flex-1 min-h-0")}>
            <fieldset disabled={Boolean(done)} className="min-w-0 m-0 p-0 border-0">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
                {/* KIRI: isian */}
                <div className="md:col-span-7 space-y-4 min-w-0">
                  <div className="flex items-stretch gap-2 flex-wrap">
                    <div className={cn("flex-1 min-w-[200px] grid gap-1 bg-[#F7F3EB] p-1 rounded-2xl border-2 border-[#E6DFD2]", isCashbookUser ? "grid-cols-3" : "grid-cols-2")} role="tablist" aria-label="Jenis catatan">
                      {(isCashbookUser ? (["expense", "income", "saving"] as const) : (["expense", "income"] as const)).map((t) => (
                        <button
                          key={t}
                          type="button"
                          role="tab"
                          aria-selected={txType === t}
                          onClick={() => {
                            soundEffects.tactileClick();
                            setTxType(t);
                            setCategory(defaultCat(t === "income" ? "income" : "expense"));
                            setCreating(null);
                            touched();
                          }}
                          className={cn(
                            "py-1.5 px-2 rounded-xl font-display text-xs sm:text-sm font-extrabold transition-all cursor-pointer flex items-center justify-center gap-1.5",
                            txType === t
                              ? t === "expense"
                                ? "bg-[#FF8B7B] text-[#3D352E] border-b-[3px] border-b-[#E06353]"
                                : t === "income"
                                ? "bg-[#58CC02] text-white border-b-[3px] border-b-[#46A302]"
                                : "bg-[#FFC800] text-[#4A3500] border-b-[3px] border-b-[#E0A800]"
                              : "text-[#7A6E65] hover:text-[#3D352E]"
                          )}
                        >
                          {t === "saving" ? <GlyphInline name="piggy" className="w-4 h-4" /> : <CozyIcon name={t === "expense" ? "cat_snack" : "cat_income"} size={16} />}
                          {t === "expense" ? "Keluar" : t === "income" ? "Masuk" : "Nabung"}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-stretch rounded-2xl border-2 border-[#E6DFD2] bg-white overflow-hidden">
                      <button type="button" aria-label="Sehari sebelumnya" disabled={pickedDate.date <= minDate} onClick={() => stepDate(-1)} className="px-2 hover:bg-[#F7F3EB] cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed">
                        <GlyphInline name="chevron_left" className="w-3.5 h-3.5" />
                      </button>
                      <button
                        id="tx-date"
                        type="button"
                        aria-expanded={pickerOpen}
                        aria-label={`Tanggal catatan: ${longDateLabel(pickedDate.date)}. Ketuk untuk memilih tanggal lain`}
                        onClick={() => {
                          soundEffects.tactileClick();
                          setPickerOpen((v) => !v);
                        }}
                        className={cn("flex items-center gap-1.5 px-2 font-display text-xs font-extrabold cursor-pointer", isBackdated ? "bg-[#EEF8FF] text-[#1B4F7A]" : "text-[#3D352E]")}
                      >
                        <CozyIcon name="calendar_streak" size={18} />
                        <motion.span key={pickedDate.date} initial={{ y: -6, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
                          {dateRelative}
                        </motion.span>
                      </button>
                      <button type="button" aria-label="Sehari sesudahnya" disabled={!isBackdated} onClick={() => stepDate(1)} className="px-2 hover:bg-[#F7F3EB] cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed">
                        <GlyphInline name="chevron_right" className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <AnimatePresence initial={false}>
                    {pickerOpen && (
                      <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                        <MiniDatePicker
                          value={pickedDate.date}
                          min={minDate}
                          max={todayStr}
                          onPick={(d) => {
                            setTxDate(d >= todayStr ? null : d);
                            setPickerOpen(false);
                            touched();
                          }}
                        />
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {txType === "expense" && (
                    <div className="flex items-center gap-1 border-b-2 border-[#E6DFD2]" role="tablist" aria-label="Cara mencatat">
                      {(
                        [
                          { id: "detailed", label: "Rinci per barang", pts: 10 },
                          { id: "quick", label: "Total saja", pts: 5 },
                        ] as const
                      ).map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          role="tab"
                          aria-selected={inputMode === m.id}
                          onClick={() => {
                            soundEffects.tactileClick();
                            setInputMode(m.id);
                            setCreating(null);
                            touched();
                          }}
                          className={cn("relative px-3 py-2 font-display text-xs sm:text-sm font-extrabold cursor-pointer flex items-center gap-1.5", inputMode === m.id ? "text-[#3D352E]" : "text-[#7A6E65] hover:text-[#3D352E]")}
                        >
                          {m.label}
                          {!isBackdated && (
                            <span className={cn("text-[10px] px-1.5 py-px rounded-md", inputMode === m.id ? "bg-[#FFC800] text-[#4A3500]" : "bg-[#F7F3EB] text-[#7A6E65]")}>+{m.pts}</span>
                          )}
                          {inputMode === m.id && <motion.span layoutId="mode-underline" className="absolute left-2 right-2 -bottom-[2px] h-[3px] rounded-full bg-[#38B6FF]" />}
                        </button>
                      ))}
                    </div>
                  )}

                  {isDetailed ? (
                    <div className="space-y-2">
                      <AnimatePresence initial={false}>
                        {rows.map((row, idx) => {
                          const active = idx === activeIdx;
                          const m = meta(row.category);
                          const bad = issue && "rowKey" in issue && issue.rowKey === row.key;
                          return (
                            <motion.div
                              key={row.key}
                              layout
                              initial={{ opacity: 0, y: -8, scale: 0.98 }}
                              animate={{ opacity: 1, y: 0, scale: 1, x: bad ? [0, -6, 6, -3, 0] : 0 }}
                              exit={{ opacity: 0, x: 30 }}
                              transition={{ type: "spring", stiffness: 420, damping: 30, x: { type: "tween", duration: 0.4 } }}
                              onFocusCapture={() => setActiveKey(row.key)}
                              onClick={() => setActiveKey(row.key)}
                              className={cn(
                                "rounded-2xl border-2 bg-white transition-colors",
                                bad ? "border-[#FF8B7B] shadow-[0_3px_0_#FFCDC6]" : active ? "border-[#38B6FF] shadow-[0_3px_0_#BCE3FF]" : "border-[#E6DFD2]"
                              )}
                            >
                              <div className="flex items-center gap-2 p-2">
                                <span className="w-2.5 self-stretch rounded-full shrink-0" style={{ background: m.color }} title={row.category} aria-hidden />
                                <input
                                  id={`tx-name-${row.key}`}
                                  type="text"
                                  aria-label={`Nama barang ${idx + 1}`}
                                  aria-invalid={rowIssue(row.key, "name") || undefined}
                                  value={row.item_name}
                                  onChange={(e) => updateRow(row.key, { item_name: e.target.value })}
                                  placeholder={ITEM_PLACEHOLDERS[idx % ITEM_PLACEHOLDERS.length]}
                                  className={cn(
                                    "flex-1 min-w-0 px-2 py-1.5 rounded-xl text-sm font-bold text-[#3D352E] placeholder:text-[#B5A99A] focus:bg-[#F7F3EB] focus:outline-none",
                                    rowIssue(row.key, "name") ? "bg-[#FFF2F0]" : "bg-transparent"
                                  )}
                                />
                                <div className={cn("flex items-center gap-0.5 shrink-0 rounded-xl pl-2", rowIssue(row.key, "price") ? "bg-[#FFF2F0] ring-2 ring-[#FF8B7B]" : "bg-[#F7F3EB]")}>
                                  <span className="text-[11px] font-display font-extrabold text-[#7A6E65]">Rp</span>
                                  <GroupedNumberInput
                                    id={`tx-price-${row.key}`}
                                    aria-label={`Harga barang ${idx + 1}`}
                                    aria-invalid={rowIssue(row.key, "price") || undefined}
                                    value={row.unit_price || ""}
                                    onChange={(d) => updateRow(row.key, { unit_price: Number(d) })}
                                    placeholder="0"
                                    className="w-20 sm:w-24 px-1.5 py-1.5 bg-transparent font-display font-extrabold tabular-nums text-sm text-[#3D352E] focus:outline-none"
                                  />
                                </div>
                                {rows.length > 1 && (
                                  <button
                                    type="button"
                                    aria-label={`Hapus barang ${idx + 1}`}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleRemoveRow(row.key);
                                    }}
                                    className="p-1.5 rounded-xl text-[#C9BBAA] hover:bg-[#FFF2F0] hover:text-[#E06353] cursor-pointer shrink-0"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                )}
                              </div>
                              <div className="px-2 pb-2 space-y-1.5" id={`tx-cat-${row.key}`} tabIndex={-1}>
                                <CategoryCombobox
                                  compact
                                  label={`Kategori barang ${idx + 1}`}
                                  value={row.category}
                                  options={options}
                                  owners={hasWallets ? cats.owners.expense : undefined}
                                  invalid={Boolean(rowIssue(row.key, "category")) || (issue?.kind === "wallet" && issue.category === row.category)}
                                  onChange={(name) => updateRow(row.key, { category: name, catTouched: true })}
                                  onCreate={(name) => onCreateCategory(name, row.key)}
                                />
                                {creating?.rowKey === row.key && newCategoryPanel}
                                <AnimatePresence initial={false}>
                                  {active && (
                                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                                      <ChipScroller label="Tambah harga cepat" roomy={false}>
                                        {QUICK_PRICE_CHIPS.map((chip) => (
                                          <button
                                            key={chip}
                                            type="button"
                                            onClick={() => addChip(chip)}
                                            className="px-2 py-0.5 rounded-lg bg-[#F7F3EB] hover:bg-white border border-[#E6DFD2] font-display font-extrabold tabular-nums text-[11px] text-[#7A6E65] cursor-pointer"
                                          >
                                            +{formatCompactRupiah(chip, { withPrefix: false })}
                                          </button>
                                        ))}
                                      </ChipScroller>
                                    </motion.div>
                                  )}
                                </AnimatePresence>
                              </div>
                            </motion.div>
                          );
                        })}
                      </AnimatePresence>
                      <button
                        type="button"
                        onClick={handleAddRow}
                        className="w-full py-2.5 rounded-2xl border-2 border-dashed border-[#D4C9B4] text-xs font-display font-extrabold text-[#7A6E65] hover:border-[#38B6FF] hover:text-[#1E88E5] hover:bg-[#EEF8FF] cursor-pointer transition-colors"
                      >
                        + Tambah barang
                      </button>
                    </div>
                  ) : isSaving ? (
                    <div className="space-y-3" data-tour="cash-saving">
                      <div>
                        <p className="text-xs font-display font-extrabold text-[#7A6E65] mb-1.5">Celengan tujuan</p>
                        {goals.length === 0 ? (
                          <div className={cn("rounded-2xl border-2 border-dashed p-3 text-xs font-bold text-[#7A6E65]", issue?.kind === "goal" ? "border-[#FF8B7B] bg-[#FFF7F5]" : "border-[#E6DFD2] bg-white")}>
                            Belum ada celengan.{" "}
                            <Link href="/app/kas/dompet" onClick={() => onDone?.()} className="font-extrabold text-[#1E88E5] underline">
                              Buat celengan impian
                            </Link>
                          </div>
                        ) : (
                          <ChipScroller label="Pilih celengan" roomy={false}>
                            {goals.map((g) => {
                              const on = pickedGoal?.id === g.id;
                              const pct = g.targetAmount > 0 ? Math.min(100, Math.round((g.savedAmount / g.targetAmount) * 100)) : 0;
                              return (
                                <button
                                  key={g.id}
                                  type="button"
                                  aria-pressed={on}
                                  onClick={() => {
                                    soundEffects.tactileClick();
                                    setGoalId(g.id);
                                    touched();
                                  }}
                                  className={cn("shrink-0 w-36 text-left rounded-2xl border-2 px-2.5 py-2 cursor-pointer", on ? "bg-[#FFF3F6] border-[#FF9EB5] border-b-[3px]" : "bg-white border-[#E6DFD2] hover:border-[#FFC7D4]")}
                                >
                                  <span className="flex items-center gap-1.5">
                                    <GlyphInline name="piggy" className="w-4 h-4 shrink-0" />
                                    <span className="truncate font-display text-xs font-extrabold text-[#3D352E]">{g.name}</span>
                                  </span>
                                  <span className="mt-1.5 block h-1.5 rounded-full bg-[#F7F3EB] overflow-hidden">
                                    <motion.span className="block h-full rounded-full bg-[#FF9EB5]" initial={{ width: 0 }} animate={{ width: `${pct}%` }} />
                                  </span>
                                  <span className="mt-1 block text-[10px] font-bold text-[#7A6E65] tabular-nums truncate">
                                    {pct}% · {formatRupiah(g.savedAmount)}
                                  </span>
                                </button>
                              );
                            })}
                          </ChipScroller>
                        )}
                      </div>
                      <div>
                        <label htmlFor="tx-quick-amount" className="block text-xs font-display font-extrabold text-[#7A6E65] mb-1.5">
                          Mau nabung berapa?
                        </label>
                        <div className="relative">
                          <span className="absolute left-4 top-1/2 -translate-y-1/2 font-display font-extrabold text-[#7A6E65]">Rp</span>
                          <GroupedNumberInput
                            id="tx-quick-amount"
                            aria-invalid={issue?.kind === "amount" || undefined}
                            value={quickAmount}
                            onChange={(v) => {
                              setQuickAmount(v);
                              touched();
                            }}
                            placeholder="0"
                            className={cn(
                              "w-full pl-11 pr-4 py-3 rounded-2xl border-2 bg-white font-display font-extrabold tabular-nums text-xl text-[#3D352E] focus:outline-none focus:border-[#FFC800]",
                              issue?.kind === "amount" ? "border-[#FF8B7B] bg-[#FFF7F5]" : "border-[#E6DFD2]"
                            )}
                          />
                        </div>
                        <ChipScroller label="Nominal cepat" className="mt-2" roomy={false}>
                          {QUICK_PRICE_CHIPS.map((chip) => (
                            <button
                              key={chip}
                              type="button"
                              onClick={() => addChip(chip)}
                              className="px-2.5 py-1 rounded-lg border border-[#E6DFD2] bg-[#F7F3EB] hover:bg-white font-display font-extrabold tabular-nums text-xs text-[#7A6E65] cursor-pointer"
                            >
                              +{formatCompactRupiah(chip, { withPrefix: false })}
                            </button>
                          ))}
                        </ChipScroller>
                      </div>
                      <div className={cn("rounded-2xl", issue?.kind === "source" && "ring-2 ring-[#FF8B7B] ring-offset-2")}>
                        <p className="text-xs font-display font-extrabold text-[#7A6E65] mb-1.5">Uangnya dari mana?</p>
                        <SavingSourcePicker
                          userId={userProfile.id}
                          value={savingSource}
                          amount={finalTotal}
                          goalName={pickedGoal?.name}
                          onUseAll={(n) => setQuickAmount(String(n))}
                          onChange={(id) => {
                            setSavingSource(id);
                            touched();
                          }}
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div>
                        <label htmlFor="tx-quick-amount" className="block text-xs font-display font-extrabold text-[#7A6E65] mb-1.5">
                          Berapa totalnya?
                        </label>
                        <div className="relative">
                          <span className="absolute left-4 top-1/2 -translate-y-1/2 font-display font-extrabold text-[#7A6E65]">Rp</span>
                          <GroupedNumberInput
                            id="tx-quick-amount"
                            aria-invalid={issue?.kind === "amount" || undefined}
                            value={quickAmount}
                            onChange={(v) => {
                              setQuickAmount(v);
                              touched();
                            }}
                            placeholder="0"
                            className={cn(
                              "w-full pl-11 pr-4 py-3 rounded-2xl border-2 bg-white font-display font-extrabold tabular-nums text-xl text-[#3D352E] focus:outline-none focus:border-[#38B6FF]",
                              issue?.kind === "amount" ? "border-[#FF8B7B] bg-[#FFF7F5]" : "border-[#E6DFD2]"
                            )}
                          />
                        </div>
                        <ChipScroller label="Nominal cepat" className="mt-2" roomy={false}>
                          {QUICK_PRICE_CHIPS.map((chip) => (
                            <button
                              key={chip}
                              type="button"
                              onClick={() => addChip(chip)}
                              className="px-2.5 py-1 rounded-lg border border-[#E6DFD2] bg-[#F7F3EB] hover:bg-white font-display font-extrabold tabular-nums text-xs text-[#7A6E65] cursor-pointer"
                            >
                              +{formatCompactRupiah(chip, { withPrefix: false })}
                            </button>
                          ))}
                        </ChipScroller>
                      </div>
                      <input
                        type="text"
                        aria-label="Keterangan singkat"
                        value={customTitle}
                        onChange={(e) => {
                          setCustomTitle(e.target.value);
                          touched();
                        }}
                        placeholder={txType === "expense" ? "Keterangan (cth: Makan siang)" : "Keterangan (cth: Uang saku mingguan)"}
                        className="w-full px-3.5 py-2.5 rounded-2xl border-2 border-[#E6DFD2] bg-white font-bold text-sm focus:outline-none focus:border-[#38B6FF]"
                      />
                      <div>
                        <p className="text-xs font-display font-extrabold text-[#7A6E65] mb-1.5">Kategori</p>
                        <CategoryCombobox
                          label={txType === "expense" ? "Kategori pengeluaran" : "Kategori pemasukan"}
                          value={category}
                          options={options}
                          owners={hasWallets ? cats.owners[kind] : undefined}
                          unlinkedText={txType === "income" ? "tidak dibagi otomatis" : "belum ada dompet"}
                          warnUnlinked={txType === "expense"}
                          invalid={issue?.kind === "category" || (issue?.kind === "wallet" && issue.category === category)}
                          onChange={(name) => {
                            setCategory(name);
                            touched();
                          }}
                          onCreate={(name) => onCreateCategory(name)}
                        />
                      </div>
                      {creating && !creating.rowKey && newCategoryPanel}
                    </div>
                  )}

                  {txType === "expense" && isCashbookUser && !hasWallets && !isBackdated && (
                    <p className="text-xs font-bold text-[#7A6E65] leading-relaxed">
                      Belum punya dompet, catatan tetap tersimpan.{" "}
                      <Link href="/app/kas/dompet" onClick={() => onDone?.()} className="font-extrabold text-[#1E88E5] underline">
                        Buka dompet
                      </Link>
                    </p>
                  )}
                  {needsWallet && <ReimbursableToggle checked={isReimbursable} onChange={setIsReimbursable} />}
                </div>

                {/* KANAN: struk + ringkasan pecahan & dompet */}
                <div className="md:col-span-5 space-y-3 min-w-0 md:sticky md:top-0">
                  <ReceiptPrinterScene lines={receiptLines} total={finalTotal} tone={txType === "income" ? "income" : "expense"} celebrate={Boolean(done) || (comboStatus.isValidCombo && !isBackdated)} />
                  {!isSaving && (isDetailed ? groups.length > 0 : finalTotal > 0) && hasWallets && useWallet && isCashbookUser && (
                    <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="rounded-2xl bg-white border-2 border-[#E6DFD2] p-3 space-y-1.5">
                      <p className="text-[11px] font-display font-extrabold uppercase tracking-wide text-[#7A6E65]">
                        {isDetailed && groups.length > 1 ? `Disimpan jadi ${groups.length} catatan` : txType === "income" ? "Masuk ke" : "Dibayar dari"}
                      </p>
                      {(isDetailed ? groups.map((g) => ({ category: g.category, total: g.total, n: g.rows.length })) : [{ category, total: finalTotal, n: 0 }]).map((g) => {
                        const w = walletFor(g.category);
                        return (
                          <div key={g.category} className="flex items-center justify-between gap-2 text-xs font-bold text-[#3D352E]">
                            <span className="min-w-0">
                              <span className="block truncate">
                                {g.category}
                                {g.n > 0 && <span className="text-[#7A6E65]"> · {g.n}</span>}
                              </span>
                              <span className={cn("block truncate text-[10px]", w ? "text-[#7A6E65]" : txType === "expense" ? "text-[#C83E2B]" : "text-[#A39A90]")}>
                                {w ? (w.type === "grant" ? `→ dana darurat (${w.name.replace(/^Kebutuhan: /, "")})` : `→ ${w.name}`) : txType === "expense" ? "belum ada dompet" : "uang belum dibagi"}
                              </span>
                            </span>
                            <span className="font-display font-extrabold tabular-nums shrink-0">{formatRupiah(g.total)}</span>
                          </div>
                        );
                      })}
                    </motion.div>
                  )}
                </div>
              </div>

              {(guardMsg || guard) && (
                <div className="mt-4 space-y-3">
                  {guardMsg && (
                    <p className="rounded-2xl bg-[#FFF2F0] border-2 border-[#FFCDC6] p-3 text-xs font-bold text-[#8F2A1B] leading-relaxed" role="alert">
                      {guardMsg}
                    </p>
                  )}
                  {guard === "cooling" && <CoolingOffPanel amount={finalTotal} onPostpone={postpone} onBought={() => commit(true)} />}
                  {guard === "short" && fin && fin.unallocated > 0 && (
                    <TactileButton
                      type="button"
                      variant="matcha"
                      size="md"
                      fullWidth
                      onClick={() => {
                        const r = autoSplit(userProfile.id);
                        if (r.success) {
                          notify.success("Uang dibagi ke dompet", r.message);
                          commit(true);
                        } else notify.warn("Belum bisa dibagi", r.message);
                      }}
                    >
                      Bagi Uang Otomatis ({formatRupiah(fin.unallocated)} belum dibagi)
                    </TactileButton>
                  )}
                  {guard === "short" && shortWalletView && shortTarget && fin && (
                    <ShortBalancePanel
                      target={shortWalletView}
                      shortBy={shortTarget.shortBy}
                      wallets={spendWalletViews}
                      onCancel={resetGuards}
                      onTransfer={(fromId, amount, reason) => {
                        const res = transferBalance(userProfile.id, fromId, shortWalletView.id, amount, reason);
                        if (!res.success) return res.message;
                        notify.success("Saldo digeser", res.message);
                        commit(true);
                        return null;
                      }}
                    />
                  )}
                </div>
              )}
            </fieldset>
            </div>

            {/* Footer: Kak Lumi + satu tombol utama */}
            <div className={cn("px-4 sm:px-6 py-3 border-t-2 border-[#E6DFD2] bg-white shrink-0 flex flex-col md:flex-row md:items-end gap-2.5", inline ? "rounded-b-3xl" : "md:rounded-b-3xl")}>
              <LumiScribe
                className="flex-1"
                mood={lumiMood}
                text={lumiText}
                burstKey={lumiBurst}
                lines={isDetailed ? filledRows.length : finalTotal > 0 ? 2 : 0}
                stamp={Boolean(done)}
              >
                {issue?.kind === "wallet" &&
                  cats.linkable.map((w) => (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => {
                        const r = linkCategoryToWallet(userProfile.id, issue.category, "expense", w.id);
                        if (!r.success) return notify.warn("Belum bisa", r.message);
                        soundEffects.coinChime();
                        setIssue(null);
                        setLumiBurst((k) => k + 1);
                        notify.success("Kategori terhubung", r.message);
                      }}
                      className="px-2 py-1 rounded-lg bg-white border-2 border-[#9BD3FF] border-b-[3px] text-[11px] font-display font-extrabold text-[#1B4F7A] hover:bg-[#EEF8FF] cursor-pointer"
                    >
                      {w.name}
                    </button>
                  ))}
              </LumiScribe>
              <TactileButton type="submit" variant="matcha" size="lg" className="md:w-[280px] md:shrink-0" fullWidth disabled={Boolean(done)}>
                <CozyIcon name="check_badge" size={22} />
                <span>
                  {done ? "Tersimpan!" : `Simpan ${formatRupiah(finalTotal)}`}
                  {!done && isDetailed && groups.length > 1 ? ` (${groups.length})` : ""}
                </span>
                {!done && pointsBadge > 0 && <span className="px-2 py-0.5 rounded-xl bg-[#FFC800] text-[#4A3500] text-xs font-display font-extrabold shrink-0">+{pointsBadge}</span>}
              </TactileButton>
            </div>
          </form>
          </>
  );
}

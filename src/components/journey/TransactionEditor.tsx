"use client";

/**
 * Edit & hapus catatan kas, dengan dua lapis pengaman agar tidak terjadi tanpa sengaja:
 *  - Edit: lembar form -> "Simpan Perubahan" -> modal konfirmasi yang memperlihatkan nilai sebelum -> sesudah.
 *  - Hapus: modal konfirmasi yang memperlihatkan judul, rincian barang, dan total, serta bahwa tindakan ini permanen.
 * V5.8: catatan tanggal berapa pun bisa diubah (tidak lagi terkunci setelah hari berganti), dan catatan rinci
 * memperlihatkan daftar barangnya sehingga nama & harga tiap barang bisa diperbaiki; total dihitung ulang otomatis.
 * Tabungan Celengan dan pemasukan hasil pencairan Poin tetap dikunci.
 * Poin & XP yang sudah didapat tidak berubah, dan kuota 3 transaksi berpoin per hari tetap terhitung.
 */
import { GroupedNumberInput } from "@/components/ui/MoneyInput";
import React, { useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { GlyphIcon } from "@/components/illustrations/GlyphIcons";
import { CategoryIcon } from "@/components/illustrations/CozyIcons";
import { Trash2 } from "@/components/illustrations/UiGlyphs";
import { CozySheet } from "@/components/ui/CozySheet";
import { CozyConfirmModal } from "@/components/ui/CozyConfirmModal";
import { TactileButton, formatRupiah } from "@/components/ui/CozyPrimitives";
import { useBukuDompetStore } from "@/store/useBukuDompetStore";
import type { TransactionRecord } from "@/lib/spending-detective";
import { CategoryCombobox } from "@/components/ui/CategoryCombobox";
import { NewCategoryForm } from "@/components/wallet/CategorySheets";
import { useUserCategories } from "@/lib/use-categories";
import { TX_TITLE_MAX, transactionLockReason } from "@/lib/transaction-rules";
import { localDateStr, longDateLabel } from "@/lib/dates";
import { notify } from "@/lib/notify";
import { soundEffects } from "@/lib/sound-effects";
import { cn } from "@/lib/utils";

type DraftItem = { key: string; id?: string; item_name: string; quantity: number; unit_price: number };

const toDraft = (tx: TransactionRecord): DraftItem[] =>
  (tx.items ?? []).map((it) => ({
    key: it.id,
    id: it.id,
    item_name: it.item_name,
    quantity: Number(it.quantity) || 1,
    unit_price: Number(it.unit_price) || 0,
  }));

const lineTotal = (it: { quantity: number; unit_price: number }) => (Number(it.quantity) || 1) * (Number(it.unit_price) || 0);

/** Daftar barang (struk mini) untuk modal konfirmasi. */
function ItemReceipt({
  rows,
  total,
  removed = [],
  marks,
}: {
  rows: { key: string; item_name: string; quantity: number; unit_price: number }[];
  total: number;
  removed?: { key: string; item_name: string; quantity: number; unit_price: number }[];
  marks?: Record<string, "baru" | "diubah">;
}) {
  return (
    <div className="rounded-2xl bg-[#FFFDF9] border-2 border-dashed border-[#E6DFD2] p-3 space-y-1.5">
      {rows.map((it) => (
        <div key={it.key} className="flex items-center justify-between gap-2 text-xs font-bold text-[#3D352E]">
          <span className="min-w-0 truncate">
            {it.item_name}
            {it.quantity > 1 && <span className="text-[#7A6E65]"> ×{it.quantity}</span>}
            {marks?.[it.key] && (
              <span
                className={cn(
                  "ml-1.5 px-1.5 py-px rounded-md text-[9px] font-display font-extrabold uppercase",
                  marks[it.key] === "baru" ? "bg-[#EFFBE6] text-[#2B6B00]" : "bg-[#EEF8FF] text-[#1B4F7A]"
                )}
              >
                {marks[it.key]}
              </span>
            )}
          </span>
          <span className="font-display font-extrabold tabular-nums shrink-0">{formatRupiah(lineTotal(it))}</span>
        </div>
      ))}
      {removed.map((it) => (
        <div key={it.key} className="flex items-center justify-between gap-2 text-xs font-bold text-[#C83E2B] line-through opacity-70">
          <span className="min-w-0 truncate">{it.item_name}</span>
          <span className="font-display font-extrabold tabular-nums shrink-0">{formatRupiah(lineTotal(it))}</span>
        </div>
      ))}
      <div className="pt-1.5 mt-1 border-t border-[#E6DFD2] flex items-center justify-between text-xs font-display font-extrabold text-[#3D352E]">
        <span>Total</span>
        <span className="tabular-nums">{formatRupiah(total)}</span>
      </div>
    </div>
  );
}

export function TransactionActions({ tx }: { tx: TransactionRecord }) {
  const activeProfileId = useBukuDompetStore((s) => s.activeProfileId);
  const updateTransaction = useBukuDompetStore((s) => s.updateTransaction);
  const removeTransaction = useBukuDompetStore((s) => s.removeTransaction);

  const [editOpen, setEditOpen] = useState<boolean>(false);
  const savedRef = useRef<boolean>(false);
  const [confirmSaveOpen, setConfirmSaveOpen] = useState<boolean>(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState<boolean>(false);
  const [title, setTitle] = useState<string>(tx.title);
  const [category, setCategory] = useState<string>(tx.category);
  const [amount, setAmount] = useState<string>(String(tx.total_amount));
  const [draftItems, setDraftItems] = useState<DraftItem[]>(() => toDraft(tx));

  const cats = useUserCategories(tx.user_id);
  const [creating, setCreating] = useState<string | null>(null);
  const hasItems = Boolean(tx.items && tx.items.length > 0);
  const origItems = useMemo(() => toDraft(tx), [tx]);

  const draftValid = draftItems.filter((it) => it.item_name.trim() && Number(it.unit_price) > 0);
  const draftTotal = draftValid.reduce((s, it) => s + lineTotal(it), 0);

  // Perubahan barang: baru, diubah, dihapus (dicocokkan lewat id barang).
  const itemDiff = useMemo(() => {
    const marks: Record<string, "baru" | "diubah"> = {};
    for (const it of draftValid) {
      const orig = it.id ? origItems.find((o) => o.id === it.id) : undefined;
      if (!orig) marks[it.key] = "baru";
      else if (orig.item_name !== it.item_name.trim() || orig.unit_price !== Number(it.unit_price) || orig.quantity !== it.quantity) marks[it.key] = "diubah";
    }
    const keptIds = new Set(draftValid.map((it) => it.id).filter(Boolean));
    const removed = origItems.filter((o) => !keptIds.has(o.id));
    return { marks, removed, changed: Object.keys(marks).length > 0 || removed.length > 0 };
  }, [draftValid, origItems]);

  const lock = transactionLockReason(tx, activeProfileId, localDateStr());
  if (lock) {
    // Hanya tampilkan penanda untuk catatan milik sendiri yang dibuat otomatis oleh sistem.
    if (tx.user_id !== activeProfileId || tx.type === "saving") return null;
    return (
      <p className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-[#7A6E65]" title={lock}>
        <GlyphIcon name="lock" size={12} /> Otomatis
      </p>
    );
  }

  const catKind = tx.type === "income" ? "income" : "expense";
  const catOptions = cats.of(catKind);
  // Kategori lama yang sudah dihapus tetap ditampilkan agar catatan lama bisa disimpan tanpa diganti.
  const options = catOptions.some((o) => o.name === tx.category)
    ? catOptions
    : [...catOptions, { name: tx.category, kind: catKind, group: tx.need_or_want === "need" ? "need" : "want", color: "#A39A90", custom: true } as (typeof catOptions)[number]];
  // Pengeluaran yang terhubung ke dompet ikut pindah ke dompet pemegang kategori barunya.
  const nextWallet = tx.type === "expense" && tx.walletId && !tx.linkedGrantId && category !== tx.category ? cats.owners.expense.get(category) : undefined;
  const amountNum = Number(amount);
  const nextTotal = hasItems ? draftTotal : Math.round(amountNum) || 0;
  const amountOk = hasItems ? draftValid.length > 0 : Number.isFinite(amountNum) && amountNum > 0;
  const titleOk = title.trim().length > 0;
  const changed =
    title.trim() !== tx.title || category !== tx.category || (hasItems ? itemDiff.changed : Math.round(amountNum) !== tx.total_amount);

  const openEdit = () => {
    soundEffects.tactileClick();
    setTitle(tx.title);
    setCategory(tx.category);
    setAmount(String(tx.total_amount));
    setDraftItems(toDraft(tx));
    setCreating(null);
    setEditOpen(true);
  };

  const editItem = (key: string, patch: Partial<DraftItem>) =>
    setDraftItems((prev) => prev.map((it) => (it.key === key ? { ...it, ...patch } : it)));
  const addItem = () => {
    soundEffects.tactileClick();
    setDraftItems((prev) => [...prev, { key: `new-${Date.now()}`, item_name: "", quantity: 1, unit_price: 0 }]);
  };
  const removeItem = (key: string) => {
    soundEffects.tactileClick();
    setDraftItems((prev) => (prev.length <= 1 ? prev : prev.filter((it) => it.key !== key)));
  };

  const doSave = () => {
    const res = updateTransaction(tx.id, {
      title,
      category,
      total_amount: hasItems ? undefined : amountNum,
      need_or_want: options.find((o) => o.name === category)?.group === "need" ? "need" : "want",
      ...(nextWallet && nextWallet.id !== tx.walletId ? { walletId: nextWallet.id } : {}),
      items: hasItems ? draftValid.map(({ item_name, quantity, unit_price }) => ({ item_name, quantity, unit_price })) : undefined,
    });
    if (res.success) {
      notify.success("Catatan diperbarui", `${title.trim()} • ${formatRupiah(nextTotal)}`);
      savedRef.current = true;
      setEditOpen(false);
    } else {
      notify.warn("Belum bisa disimpan", res.message);
    }
  };

  const doDelete = () => {
    const res = removeTransaction(tx.id);
    if (res.success) notify.success("Catatan dihapus", `${tx.title} sudah dihapus dari buku kas.`);
    else notify.warn("Belum bisa dihapus", res.message);
  };

  const diffLines: string[] = [];
  if (title.trim() !== tx.title) diffLines.push(`Judul: ${tx.title} → ${title.trim()}`);
  if (category !== tx.category) diffLines.push(`Kategori: ${tx.category} → ${category}`);
  if (nextWallet && nextWallet.id !== tx.walletId) diffLines.push(`Dompet: pindah ke ${nextWallet.name}`);
  if (nextTotal !== tx.total_amount) diffLines.push(`Total: ${formatRupiah(tx.total_amount)} → ${formatRupiah(nextTotal)}`);
  if (hasItems && itemDiff.changed && nextTotal === tx.total_amount) diffLines.push("Rincian barang diperbarui");

  const isPast = tx.transaction_date !== localDateStr();
  const dateLabel = longDateLabel(tx.transaction_date);

  return (
    <>
      <div className="mt-2.5 flex items-center gap-2 flex-wrap">
        <button
          type="button"
          onClick={openEdit}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F7F3EB] border-2 border-[#E6DFD2] border-b-[3px] border-b-[#D4C9B4] active:border-b-[1px] active:translate-y-[2px] font-display text-xs font-extrabold text-[#3D352E] cursor-pointer"
        >
          <GlyphIcon name="pencil" size={13} /> Edit
        </button>
        <button
          type="button"
          onClick={() => {
            soundEffects.tactileClick();
            setConfirmDeleteOpen(true);
          }}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border-2 border-[#FFCDC6] border-b-[3px] border-b-[#F2A99E] active:border-b-[1px] active:translate-y-[2px] font-display text-xs font-extrabold text-[#C83E2B] cursor-pointer"
        >
          <GlyphIcon name="trash" size={13} /> Hapus
        </button>
      </div>

      <CozySheet
        open={editOpen}
        onOpenChange={setEditOpen}
        title="Edit Catatan Kas"
        description={`${dateLabel}${isPast ? " • catatan lama tetap bisa diperbaiki" : ""}`}
        icon={<GlyphIcon name="pencil" size={28} />}
        maxWidthClass="md:max-w-lg"
        footer={
          <div className="flex flex-col-reverse sm:flex-row gap-2">
            <TactileButton variant="cream" fullWidth onClick={() => setEditOpen(false)}>
              Batal
            </TactileButton>
            <TactileButton
              variant="matcha"
              fullWidth
              disabled={!titleOk || !amountOk || !changed}
              onClick={() => {
                // Tutup lembar dulu: lembar (drawer modal) mengunci klik di luar dirinya, jadi modal konfirmasi
                // di atasnya tidak akan bisa ditekan. Draf tetap tersimpan; "Batal" di konfirmasi kembali ke lembar.
                setEditOpen(false);
                setConfirmSaveOpen(true);
              }}
            >
              Simpan Perubahan
            </TactileButton>
          </div>
        }
      >
        <div className="space-y-4">
          <div>
            <label htmlFor={`tx-title-${tx.id}`} className="block text-xs font-display font-extrabold text-[#3D352E] mb-1">
              Judul
            </label>
            <input
              id={`tx-title-${tx.id}`}
              type="text"
              value={title}
              maxLength={TX_TITLE_MAX}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-2xl border-2 border-[#E6DFD2] bg-white text-sm font-bold text-[#3D352E] focus:border-[#38B6FF] focus:outline-none"
            />
          </div>

          {hasItems ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-display font-extrabold text-[#3D352E]">Daftar Barang ({draftItems.length})</p>
                <button
                  type="button"
                  onClick={addItem}
                  className="text-xs font-display font-extrabold text-[#3D352E] bg-[#F7F3EB] px-2.5 py-1 rounded-xl border-2 border-[#E6DFD2] border-b-[3px] border-b-[#D4C9B4] hover:bg-white cursor-pointer"
                >
                  + Barang
                </button>
              </div>
              <div className="rounded-2xl bg-[#FFFDF9] border-2 border-dashed border-[#E6DFD2] p-2 space-y-1.5">
                <AnimatePresence initial={false}>
                  {draftItems.map((it, idx) => (
                    <motion.div
                      key={it.key}
                      layout
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, x: 24 }}
                      className="flex items-center gap-1.5"
                    >
                      <input
                        type="text"
                        aria-label={`Nama barang ${idx + 1}`}
                        value={it.item_name}
                        maxLength={TX_TITLE_MAX}
                        onChange={(e) => editItem(it.key, { item_name: e.target.value })}
                        placeholder={`Barang #${idx + 1}`}
                        className="flex-1 min-w-0 px-2.5 py-2 rounded-xl bg-white border-2 border-[#E6DFD2] text-sm font-bold text-[#3D352E] focus:border-[#38B6FF] focus:outline-none"
                      />
                      {it.quantity > 1 && (
                        <span className="text-[11px] font-display font-extrabold text-[#7A6E65] shrink-0">×{it.quantity}</span>
                      )}
                      <GroupedNumberInput
                        aria-label={`Harga barang ${idx + 1}`}
                        value={it.unit_price || ""}
                        onChange={(d) => editItem(it.key, { unit_price: Number(d) })}
                        placeholder="Harga"
                        className="w-24 px-2.5 py-2 rounded-xl bg-white border-2 border-[#E6DFD2] font-display font-extrabold tabular-nums text-sm text-[#3D352E] focus:border-[#38B6FF] focus:outline-none"
                      />
                      <button
                        type="button"
                        aria-label={`Hapus barang ${idx + 1}`}
                        disabled={draftItems.length <= 1}
                        onClick={() => removeItem(it.key)}
                        className="p-2 rounded-xl bg-[#FFF2F0] text-[#E06353] border border-[#FFCDC6] hover:bg-[#FF8B7B] hover:text-[#3D352E] cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </motion.div>
                  ))}
                </AnimatePresence>
                <div className="pt-2 mt-1 border-t border-[#E6DFD2] flex items-center justify-between px-1">
                  <span className="text-xs font-display font-extrabold text-[#7A6E65]">Total otomatis</span>
                  <motion.span
                    key={draftTotal}
                    initial={{ scale: 1.15 }}
                    animate={{ scale: 1 }}
                    className="font-display text-base font-extrabold tabular-nums text-[#3D352E]"
                  >
                    {formatRupiah(draftTotal)}
                  </motion.span>
                </div>
              </div>
            </div>
          ) : (
            <div>
              <label htmlFor={`tx-amount-${tx.id}`} className="block text-xs font-display font-extrabold text-[#3D352E] mb-1">
                Nominal (Rp)
              </label>
              <GroupedNumberInput
                id={`tx-amount-${tx.id}`}
                value={amount}
                onChange={setAmount}
                className="w-full px-3.5 py-2.5 rounded-2xl border-2 border-[#E6DFD2] bg-white font-display text-base font-extrabold tabular-nums text-[#3D352E] focus:border-[#38B6FF] focus:outline-none"
              />
            </div>
          )}

          <div>
            <p className="text-xs font-display font-extrabold text-[#3D352E] mb-1">Kategori</p>
            <CategoryCombobox
              label="Kategori catatan"
              value={category}
              options={options}
              owners={cats.linkable.length > 0 ? cats.owners[catKind] : undefined}
              unlinkedText={catKind === "income" ? "tidak dibagi" : "belum ada dompet"}
              warnUnlinked={false}
              onChange={setCategory}
              onCreate={(name) => setCreating(name)}
            />
            {creating !== null && (
              <div className="mt-2 rounded-2xl border-2 border-dashed border-[#C3EFA4] bg-[#F7FFF0] p-3">
                <NewCategoryForm
                  userId={tx.user_id}
                  kind={catKind}
                  initialName={creating}
                  onDone={(name) => {
                    setCategory(name);
                    setCreating(null);
                  }}
                  onCancel={() => setCreating(null)}
                />
              </div>
            )}
          </div>

          <p className="text-[11px] font-bold text-[#7A6E65] leading-relaxed rounded-2xl bg-[#F7F3EB] border-2 border-[#E6DFD2] px-3 py-2">
            Saldo dompet ikut menyesuaikan total baru. Poin dan XP yang sudah kamu dapat dari catatan ini tidak berubah.
          </p>
        </div>
      </CozySheet>

      <CozyConfirmModal
        open={confirmSaveOpen}
        onClose={() => {
          setConfirmSaveOpen(false);
          // Dibatalkan (atau gagal): kembali ke lembar edit dengan isian yang sama.
          if (!savedRef.current) setEditOpen(true);
          savedRef.current = false;
        }}
        onConfirm={doSave}
        title="Simpan perubahan catatan ini?"
        description={diffLines.length > 0 ? diffLines.join("  •  ") : "Tidak ada yang berubah."}
        confirmLabel="Ya, Simpan"
        confirmVariant="matcha"
        mochiMood="happy"
        badgeText={dateLabel}
      >
        {hasItems && itemDiff.changed && (
          <ItemReceipt rows={draftValid} total={draftTotal} removed={itemDiff.removed} marks={itemDiff.marks} />
        )}
      </CozyConfirmModal>

      <CozyConfirmModal
        open={confirmDeleteOpen}
        onClose={() => setConfirmDeleteOpen(false)}
        onConfirm={doDelete}
        title="Hapus catatan ini?"
        description={`"${tx.title}" (${dateLabel}) akan dihapus beserta ${hasItems ? `${origItems.length} barang di bawah ini` : "nominalnya"} dan tidak bisa dikembalikan. Poin & XP yang sudah didapat tidak ditarik.`}
        confirmLabel="Ya, Hapus"
        confirmVariant="berry"
        mochiMood="worried"
        badgeText="Tidak bisa dibatalkan"
      >
        <div className="space-y-2">
          {hasItems ? (
            <ItemReceipt rows={origItems} total={tx.total_amount} />
          ) : (
            <div className="rounded-2xl bg-[#FFFDF9] border-2 border-dashed border-[#E6DFD2] p-3 flex items-center justify-between gap-2 text-xs font-bold text-[#3D352E]">
              <span className="inline-flex items-center gap-1.5 min-w-0">
                <CategoryIcon category={tx.category} size={18} />
                <span className="truncate">{tx.category}</span>
              </span>
              <span className="font-display font-extrabold tabular-nums">{formatRupiah(tx.total_amount)}</span>
            </div>
          )}
          {tx.receiptGroupId && (
            <p className="text-[11px] font-bold text-[#7A6E65] leading-relaxed">
              Catatan ini bagian dari satu struk yang dipecah per kategori. Bagian kategori lain tidak ikut terhapus.
            </p>
          )}
        </div>
      </CozyConfirmModal>
    </>
  );
}

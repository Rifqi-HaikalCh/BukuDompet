"use client";

/**
 * Kategori ↔ Dompet (V5.8).
 * - `WalletCategorySheet`: pilih kategori pengeluaran & pemasukan yang masuk ke SATU dompet. Kategori yang sudah
 *   dipegang dompet lain tidak bisa dipilih (disiplin anggaran: satu pos = satu jatah).
 * - `CategoryManagerSheet`: tambah kategori sendiri, sembunyikan/pulihkan kategori bawaan, hapus kategori buatan.
 * - `NewCategoryForm`: form kecil yang juga dipakai langsung di modal Catat Jurnal Kas.
 * V5.9: setiap kategori bisa diberi ikon dari katalog (`CategoryIconPicker`).
 */
import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CozySheet } from "@/components/ui/CozySheet";
import { TactileButton } from "@/components/ui/CozyPrimitives";
import { CategoryBadge } from "@/components/ui/CategoryCombobox";
import { CategoryIconPicker } from "@/components/ui/CategoryIconPicker";
import { GlyphInline } from "@/components/illustrations/GlyphIcons";
import { useFinanceStore } from "@/store/useFinanceStore";
import { useUserCategories } from "@/lib/use-categories";
import { MAX_CATEGORY_NAME, type CategoryKind } from "@/lib/finance/categories";
import type { SubWallet } from "@/lib/finance/types";
import { notify } from "@/lib/notify";
import { soundEffects } from "@/lib/sound-effects";
import { cn } from "@/lib/utils";

const KIND_LABEL: Record<CategoryKind, string> = { expense: "Pengeluaran", income: "Pemasukan" };

function KindTabs({ kind, onChange }: { kind: CategoryKind; onChange: (k: CategoryKind) => void }) {
  return (
    <div role="tablist" aria-label="Jenis kategori" className="grid grid-cols-2 gap-1 bg-[#F7F3EB] p-1 rounded-2xl border-2 border-[#E6DFD2]">
      {(["expense", "income"] as const).map((k) => (
        <button
          key={k}
          type="button"
          role="tab"
          aria-selected={kind === k}
          onClick={() => {
            soundEffects.tactileClick();
            onChange(k);
          }}
          className={cn(
            "py-1.5 rounded-xl font-display text-xs font-extrabold cursor-pointer",
            kind === k ? (k === "expense" ? "bg-[#FF8B7B] text-[#3D352E]" : "bg-[#58CC02] text-white") : "text-[#7A6E65]"
          )}
        >
          {KIND_LABEL[k]}
        </button>
      ))}
    </div>
  );
}

/** Form tambah kategori. `walletId` awal opsional; pilihan dompet hanya menampilkan dompet yang bisa dihubungkan. */
export function NewCategoryForm({
  userId,
  kind,
  initialName = "",
  initialWalletId,
  onDone,
  onCancel,
}: {
  userId: string;
  kind: CategoryKind;
  initialName?: string;
  initialWalletId?: string;
  onDone?: (name: string) => void;
  onCancel?: () => void;
}) {
  const addCategory = useFinanceStore((s) => s.addCategory);
  const cats = useUserCategories(userId);
  const [name, setName] = useState(initialName);
  const [group, setGroup] = useState<"need" | "want">("want");
  const [walletId, setWalletId] = useState<string>(initialWalletId ?? cats.linkable[0]?.id ?? "");
  const [err, setErr] = useState<string | null>(null);
  const [icon, setIcon] = useState<string | null>(null);
  const [iconOpen, setIconOpen] = useState(false);
  useEffect(() => setName(initialName), [initialName]);

  const submit = () => {
    const r = addCategory(userId, { name, kind, group, walletId: walletId || undefined, icon: icon ?? undefined });
    if (!r.success || !r.name) {
      setErr(r.message);
      soundEffects.detectiveBuzz();
      return;
    }
    soundEffects.coinChime();
    notify.success("Kategori dibuat", r.message);
    setErr(null);
    setName("");
    setIcon(null);
    setIconOpen(false);
    onDone?.(r.name);
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center gap-2">
      <button
        type="button"
        aria-expanded={iconOpen}
        aria-label="Pilih ikon kategori"
        title="Pilih ikon"
        onClick={() => {
          soundEffects.tactileClick();
          setIconOpen((o) => !o);
        }}
        className={cn("shrink-0 w-10 h-10 rounded-xl border-2 border-b-[3px] grid place-items-center cursor-pointer bg-white", iconOpen ? "border-[#38B6FF]" : "border-[#E6DFD2] hover:border-[#BCE3FF]")}
      >
        <CategoryBadge name={name || "?"} icon={icon ?? undefined} color="#A39A90" size={24} />
      </button>
      <input
        value={name}
        maxLength={MAX_CATEGORY_NAME}
        onChange={(e) => {
          setName(e.target.value);
          setErr(null);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            submit();
          }
        }}
        placeholder={kind === "expense" ? "Nama kategori, mis. Laundry" : "Nama kategori, mis. Hasil Jualan"}
        aria-label="Nama kategori baru"
        className="flex-1 min-w-0 px-3 py-2 rounded-xl border-2 border-[#E6DFD2] bg-white text-sm font-bold text-[#3D352E] focus:border-[#38B6FF] focus:outline-none"
      />
      </div>
      <AnimatePresence initial={false}>
        {iconOpen && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <div className="rounded-2xl bg-white border-2 border-[#E6DFD2] p-2.5">
              <CategoryIconPicker
                value={icon ?? undefined}
                onChange={(k) => {
                  setIcon(k);
                  if (k) setIconOpen(false);
                }}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      {kind === "expense" && (
        <div className="grid grid-cols-2 gap-1.5" role="radiogroup" aria-label="Jenis pengeluaran">
          {(
            [
              { v: "need", label: "Kebutuhan", hint: "wajib, rutin" },
              { v: "want", label: "Keinginan", hint: "bisa ditahan" },
            ] as const
          ).map((g) => (
            <button
              key={g.v}
              type="button"
              role="radio"
              aria-checked={group === g.v}
              onClick={() => setGroup(g.v)}
              className={cn(
                "px-2.5 py-1.5 rounded-xl border-2 text-left cursor-pointer",
                group === g.v ? "bg-[#EEF8FF] border-[#38B6FF]" : "bg-white border-[#E6DFD2]"
              )}
            >
              <span className="block font-display text-xs font-extrabold text-[#3D352E]">{g.label}</span>
              <span className="block text-[10px] font-bold text-[#7A6E65]">{g.hint}</span>
            </button>
          ))}
        </div>
      )}
      {cats.linkable.length > 0 && (
        <label className="block">
          <span className="block text-[11px] font-display font-extrabold text-[#7A6E65] mb-1">
            {kind === "expense" ? "Dibayar dari dompet" : "Masuk ke dompet"}
          </span>
          <select
            value={walletId}
            onChange={(e) => setWalletId(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border-2 border-[#E6DFD2] bg-white text-sm font-bold text-[#3D352E] focus:border-[#38B6FF] focus:outline-none"
          >
            {kind === "income" && <option value="">Tidak dibagi otomatis</option>}
            {cats.linkable.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </select>
        </label>
      )}
      {err && (
        <p role="alert" className="text-xs font-bold text-[#C83E2B]">
          {err}
        </p>
      )}
      <div className="flex gap-2">
        {onCancel && (
          <TactileButton type="button" variant="white" size="sm" onClick={onCancel}>
            Batal
          </TactileButton>
        )}
        <TactileButton type="button" variant="matcha" size="sm" fullWidth disabled={!name.trim()} onClick={submit}>
          <GlyphInline name="plus" /> Buat Kategori
        </TactileButton>
      </div>
    </div>
  );
}

export function WalletCategorySheet({ userId, wallet, onClose }: { userId: string; wallet: SubWallet | null; onClose: () => void }) {
  const setWalletCategories = useFinanceStore((s) => s.setWalletCategories);
  const cats = useUserCategories(userId);
  const [kind, setKind] = useState<CategoryKind>("expense");
  const [picked, setPicked] = useState<Record<CategoryKind, string[]>>({ expense: [], income: [] });
  const [adding, setAdding] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!wallet) return;
    setPicked({ expense: [...wallet.categories], income: [...(wallet.incomeCategories ?? [])] });
    setKind("expense");
    setAdding(false);
    setErr(null);
  }, [wallet]);

  const live = useFinanceStore((s) => s.subWallets.find((w) => w.id === wallet?.id));
  // kategori baru yang dibuat dari sini langsung terhubung: ikutkan ke pilihan
  useEffect(() => {
    if (!live) return;
    setPicked((p) => ({
      expense: [...new Set([...p.expense, ...live.categories.filter((c) => !wallet?.categories.includes(c))])],
      income: [...new Set([...p.income, ...(live.incomeCategories ?? []).filter((c) => !(wallet?.incomeCategories ?? []).includes(c))])],
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [live?.categories.length, live?.incomeCategories?.length]);

  if (!wallet) return null;
  const options = cats.of(kind);
  const toggle = (name: string) => {
    soundEffects.tactileClick();
    setErr(null);
    setPicked((p) => ({ ...p, [kind]: p[kind].includes(name) ? p[kind].filter((x) => x !== name) : [...p[kind], name] }));
  };
  const save = () => {
    const r = setWalletCategories(userId, wallet.id, { expense: picked.expense, income: picked.income });
    if (!r.success) {
      setErr(r.message);
      soundEffects.detectiveBuzz();
      return;
    }
    notify.success("Kategori dompet tersimpan", `${wallet.name}: ${picked.expense.length} pengeluaran, ${picked.income.length} pemasukan.`);
    onClose();
  };

  return (
    <CozySheet
      open={Boolean(wallet)}
      onOpenChange={(o) => !o && onClose()}
      title={`Kategori ${wallet.name}`}
      description="Catatan dengan kategori ini otomatis memakai dompet ini. Satu kategori hanya untuk satu dompet."
      icon={<GlyphInline name="tag" className="w-7 h-7" />}
      maxWidthClass="md:max-w-lg"
      footer={
        <div className="flex gap-2">
          <TactileButton type="button" variant="white" size="lg" onClick={onClose}>
            Batal
          </TactileButton>
          <TactileButton type="button" variant="matcha" size="lg" fullWidth onClick={save}>
            Simpan Kategori
          </TactileButton>
        </div>
      }
    >
      <div className="space-y-3">
        <KindTabs kind={kind} onChange={(k) => { setKind(k); setAdding(false); }} />
        <p className="text-[11px] font-bold text-[#7A6E65] leading-relaxed">
          {kind === "expense"
            ? "Pengeluaran berkategori ini akan memotong saldo dompet ini."
            : "Pemasukan berkategori ini langsung dibagikan ke dompet ini (selama masih ada uang yang belum dibagi)."}
        </p>
        <div className="flex flex-wrap gap-1.5">
          {options.map((c) => {
            const sel = picked[kind].includes(c.name);
            const other = cats.owners[kind].get(c.name);
            const blocked = !sel && Boolean(other) && other!.id !== wallet.id;
            return (
              <button
                key={c.name}
                type="button"
                aria-pressed={sel}
                disabled={blocked}
                onClick={() => toggle(c.name)}
                title={blocked ? `Sudah dipakai ${other!.name}` : undefined}
                className={cn(
                  "inline-flex items-center gap-1.5 pl-1.5 pr-2.5 py-1 rounded-full border-2 text-[11px] font-display font-extrabold cursor-pointer transition-colors",
                  sel ? "bg-[#EFFBE6] border-[#58CC02] text-[#2E6F00]" : "bg-white border-[#E6DFD2] text-[#3D352E] hover:border-[#BCE3FF]",
                  blocked && "opacity-45 cursor-not-allowed hover:border-[#E6DFD2]"
                )}
              >
                <CategoryBadge name={c.name} color={c.color} icon={c.icon} size={16} />
                {c.name}
                {blocked && <span className="font-bold text-[#7A6E65]">· {other!.name}</span>}
                {sel && <GlyphInline name="check" className="w-3 h-3" />}
              </button>
            );
          })}
        </div>
        <AnimatePresence initial={false}>
          {adding ? (
            <motion.div key="form" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
              <div className="rounded-2xl border-2 border-dashed border-[#C3EFA4] bg-[#F7FFF0] p-3">
                <NewCategoryForm userId={userId} kind={kind} initialWalletId={wallet.id} onDone={() => setAdding(false)} onCancel={() => setAdding(false)} />
              </div>
            </motion.div>
          ) : (
            <button
              type="button"
              onClick={() => setAdding(true)}
              className="w-full py-2 rounded-2xl border-2 border-dashed border-[#D4C9B4] text-xs font-display font-extrabold text-[#7A6E65] hover:border-[#58CC02] hover:text-[#2E6F00] cursor-pointer"
            >
              + Kategori {KIND_LABEL[kind].toLowerCase()} baru untuk dompet ini
            </button>
          )}
        </AnimatePresence>
        {err && (
          <p role="alert" className="text-xs font-bold text-[#C83E2B]">
            {err}
          </p>
        )}
      </div>
    </CozySheet>
  );
}

export function CategoryManagerSheet({ userId, open, onOpenChange }: { userId: string; open: boolean; onOpenChange: (o: boolean) => void }) {
  const removeCategory = useFinanceStore((s) => s.removeCategory);
  const restoreCategory = useFinanceStore((s) => s.restoreCategory);
  const setCategoryIcon = useFinanceStore((s) => s.setCategoryIcon);
  const [iconFor, setIconFor] = useState<string | null>(null);
  const cats = useUserCategories(userId);
  const [kind, setKind] = useState<CategoryKind>("expense");
  const [ask, setAsk] = useState<string | null>(null);
  const hidden = kind === "expense" ? cats.hiddenExpense : cats.hiddenIncome;
  const list = cats.of(kind);
  const unlinked = useMemo(() => list.filter((c) => !cats.owners[kind].has(c.name)).length, [list, cats.owners, kind]);

  return (
    <CozySheet
      open={open}
      onOpenChange={onOpenChange}
      title="Kelola Kategori"
      description="Sistem menyediakan kategori bawaan. Tambah yang kamu butuhkan, sembunyikan yang tidak dipakai."
      icon={<GlyphInline name="tag" className="w-7 h-7" />}
      maxWidthClass="md:max-w-lg"
    >
      <div className="space-y-4">
        <KindTabs kind={kind} onChange={(k) => { setKind(k); setAsk(null); }} />
        {unlinked > 0 && cats.linkable.length > 0 && kind === "expense" && (
          <p className="rounded-2xl bg-[#FFFBEB] border-2 border-[#FDE08D] px-3 py-2 text-[11px] font-bold text-[#8A6A00]">
            {unlinked} kategori belum punya dompet. Hubungkan lewat tombol “Kategori” di kartu dompet.
          </p>
        )}
        <ul className="space-y-1.5">
          {list.map((c) => {
            const w = cats.owners[kind].get(c.name);
            return (
              <li key={c.name} className="rounded-2xl border-2 border-[#E6DFD2] bg-white px-2.5 py-2">
                <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-expanded={iconFor === c.name}
                  aria-label={`Ganti ikon ${c.name}`}
                  title="Ganti ikon"
                  onClick={() => {
                    soundEffects.tactileClick();
                    setIconFor((v) => (v === c.name ? null : c.name));
                  }}
                  className={cn("relative shrink-0 w-9 h-9 rounded-xl border-2 grid place-items-center cursor-pointer", iconFor === c.name ? "border-[#38B6FF] bg-[#EEF8FF]" : "border-[#E6DFD2] hover:border-[#BCE3FF]")}
                >
                  <CategoryBadge name={c.name} color={c.color} icon={c.icon} size={22} />
                  <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-white border border-[#E6DFD2] grid place-items-center">
                    <GlyphInline name="pencil" className="w-2.5 h-2.5" />
                  </span>
                </button>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-display text-xs font-extrabold text-[#3D352E]">
                    {c.name}
                    {!c.custom && <span className="ml-1.5 text-[9px] font-bold uppercase text-[#A39A90]">bawaan</span>}
                  </p>
                  <p className={cn("truncate text-[10px] font-bold", w ? "text-[#7A6E65]" : kind === "expense" ? "text-[#C83E2B]" : "text-[#A39A90]")}>
                    {w ? `→ ${w.name}` : kind === "expense" ? "Belum terhubung ke dompet" : "Masuk ke uang belum dibagi"}
                    {kind === "expense" && ` • ${c.group === "need" ? "kebutuhan" : "keinginan"}`}
                  </p>
                </div>
                {ask === c.name ? (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button type="button" onClick={() => setAsk(null)} className="text-[11px] font-bold text-[#7A6E65] underline cursor-pointer">
                      Batal
                    </button>
                    <TactileButton
                      type="button"
                      variant="peach"
                      size="sm"
                      onClick={() => {
                        notify.result(removeCategory(userId, c.name), c.custom ? "Kategori dihapus" : "Kategori disembunyikan", "Belum bisa");
                        setAsk(null);
                      }}
                    >
                      {c.custom ? "Hapus" : "Sembunyikan"}
                    </TactileButton>
                  </div>
                ) : (
                  <button
                    type="button"
                    aria-label={`${c.custom ? "Hapus" : "Sembunyikan"} ${c.name}`}
                    onClick={() => setAsk(c.name)}
                    className="p-1.5 rounded-xl text-[#C9BBAA] hover:bg-[#FFF2F0] hover:text-[#E06353] cursor-pointer shrink-0"
                  >
                    <GlyphInline name={c.custom ? "trash" : "eye"} className="w-4 h-4" />
                  </button>
                )}
                </div>
                <AnimatePresence initial={false}>
                  {iconFor === c.name && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                      <div className="pt-2.5">
                        <CategoryIconPicker
                          value={c.icon}
                          color={c.color}
                          onChange={(k) => {
                            const r = setCategoryIcon(userId, c.name, k);
                            if (!r.success) notify.warn("Belum bisa", r.message);
                            else setIconFor(null);
                          }}
                        />
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </li>
            );
          })}
        </ul>

        {hidden.length > 0 && (
          <div className="space-y-1.5">
            <p className="text-[11px] font-display font-extrabold uppercase tracking-wide text-[#7A6E65]">Disembunyikan</p>
            <div className="flex flex-wrap gap-1.5">
              {hidden.map((c) => (
                <button
                  key={c.name}
                  type="button"
                  onClick={() => notify.result(restoreCategory(userId, c.name), "Kategori dipulihkan", "Belum bisa")}
                  className="inline-flex items-center gap-1.5 pl-1.5 pr-2.5 py-1 rounded-full border-2 border-dashed border-[#D4C9B4] bg-[#F7F3EB] text-[11px] font-display font-extrabold text-[#7A6E65] hover:border-[#58CC02] cursor-pointer"
                >
                  <CategoryBadge name={c.name} color={c.color} icon={c.icon} size={16} /> {c.name} · Pulihkan
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="rounded-2xl border-2 border-dashed border-[#C3EFA4] bg-[#F7FFF0] p-3 space-y-2">
          <p className="font-display text-xs font-extrabold text-[#2E6F00]">Tambah kategori {KIND_LABEL[kind].toLowerCase()}</p>
          <NewCategoryForm key={kind} userId={userId} kind={kind} />
        </div>
      </div>
    </CozySheet>
  );
}

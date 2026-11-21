"use client";

/**
 * Dompet Terbuka (V6.0) — pengganti daftar kartu dompet yang menumpuk ke bawah.
 *
 * Pemisahan dompet = pemisahan rekening, jadi setiap dompet digambar sebagai KARTU REKENING yang terselip di
 * kantong dompet kulit yang terbuka:
 *  - Kartu-kartu bertumpuk (hanya pita atas berisi nama & saldo yang terlihat) sehingga hemat tempat.
 *  - Ketuk kartu: kartu ditarik keluar dari kantong dan rinciannya tampil (desktop: di sisi kanan, ponsel: di bawah).
 *  - "Atur Dompet" membuka `WalletEditSheet`: ganti nama, karakter, dan jumlah dana (dibatasi sisa uang yang
 *    belum dibagi), dengan ilustrasi dompet yang ikut terisi saat angkanya diubah.
 */
import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence, LayoutGroup, MotionConfig, motion } from "framer-motion";
import { ChunkyProgressBar, RollingNumber, TactileButton, formatRupiah } from "@/components/ui/CozyPrimitives";
import { CozySheet } from "@/components/ui/CozySheet";
import { MoneyInput, toInt } from "@/components/ui/MoneyInput";
import { GlyphInline } from "@/components/illustrations/GlyphIcons";
import { WalletIllustration } from "@/components/wallet/WalletIllustration";
import { SkinStage } from "@/components/wallet/CharacterSkins";
import { CategoryBadge } from "@/components/ui/CategoryCombobox";
import { GuideCharacter } from "@/components/schoolchild/GuideBuddy";
import { useFinanceStore } from "@/store/useFinanceStore";
import { useUserCategories } from "@/lib/use-categories";
import { SKIN_BACKGROUNDS, WALLET_CHARACTERS, normalizeSkin, type Skin } from "@/lib/skins";
import { isWalletLocked } from "@/lib/finance/wallets";
import { MAX_WALLET_NAME, canArchiveWallet } from "@/lib/finance/opening";
import { soundEffects } from "@/lib/sound-effects";
import { notify } from "@/lib/notify";
import { cn, formatCompactRupiah } from "@/lib/utils";
import type { WalletView } from "@/lib/finance/context";

/* ───────────── warna kartu ───────────── */

const CARD_TONES = [
  { from: "#38B6FF", to: "#1E88E5", ink: "#fff" },
  { from: "#7ED957", to: "#46A302", ink: "#fff" },
  { from: "#FFB347", to: "#E8820C", ink: "#fff" },
  { from: "#B78CFF", to: "#7A4FD6", ink: "#fff" },
  { from: "#FF8FA3", to: "#E0567A", ink: "#fff" },
  { from: "#3DD9C1", to: "#14A38C", ink: "#fff" },
];
function toneFor(w: WalletView, idx: number) {
  if (w.type === "savings") return { from: "#FFD966", to: "#E8B400", ink: "#4A3500" };
  if (w.type === "emergency") return { from: "#FF8B7B", to: "#D9473A", ink: "#fff" };
  if (w.type === "commitment") return { from: "#8C99A6", to: "#5E6B78", ink: "#fff" };
  return CARD_TONES[idx % CARD_TONES.length];
}

const TYPE_LABEL: Record<string, string> = { operational: "Dompet harian", savings: "Brankas tabungan", emergency: "Dana darurat", commitment: "Dompet komitmen", grant: "Dana pengajuan" };

/* ───────────── kartu rekening ───────────── */

function AccountCard({ w, idx, selected, onClick, today }: { w: WalletView; idx: number; selected: boolean; onClick: () => void; today: string }) {
  const t = toneFor(w, idx);
  const locked = w.type === "commitment" && isWalletLocked(w, today);
  const used = w.allocated > 0 ? Math.min(1, w.spent / w.allocated) : 0;
  return (
    <motion.button
      layout
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      aria-label={`${w.name}, saldo ${formatRupiah(w.balance)}`}
      whileHover={selected ? undefined : { y: -4 }}
      transition={{ type: "spring", stiffness: 380, damping: 32 }}
      className={cn(
        "relative w-full h-[132px] rounded-2xl text-left cursor-pointer overflow-hidden border-2 border-black/10 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-[#FFC800]",
        selected ? "shadow-[0_10px_24px_rgba(0,0,0,0.28)] z-20" : "shadow-[0_-3px_8px_rgba(0,0,0,0.18)]"
      )}
      style={{ background: `linear-gradient(135deg, ${t.from} 0%, ${t.to} 100%)`, color: t.ink }}
    >
      {/* kilau kartu */}
      <motion.span aria-hidden className="absolute -inset-y-4 w-16 rotate-12 bg-white/25 blur-sm" initial={{ x: -120 }} animate={selected ? { x: [-120, 420] } : { x: -120 }} transition={{ duration: 1.1, ease: "easeOut" }} />
      <span aria-hidden className="absolute -right-6 -top-8 w-28 h-28 rounded-full bg-white/10" />
      {/* pita atas: selalu terlihat walau kartu bertumpuk */}
      <span className="relative flex items-center gap-2 px-3 pt-2.5">
        <span className="w-7 h-5 rounded-md bg-[#FFE7A3] border border-black/20 grid grid-cols-2 gap-px p-[3px] shrink-0" aria-hidden>
          <span className="rounded-[1px] bg-[#E8B400]/60" />
          <span className="rounded-[1px] bg-[#E8B400]/60" />
        </span>
        <span className="min-w-0 flex-1 truncate font-display text-sm font-extrabold">{w.name}</span>
        {locked && <GlyphInline name="lock" className="w-3.5 h-3.5 shrink-0" />}
        <span className="shrink-0 font-display text-sm font-extrabold tabular-nums">{formatCompactRupiah(w.balance)}</span>
      </span>
      <span className="relative block px-3 mt-5">
        <span className="block text-[10px] font-bold opacity-80 uppercase tracking-wider">{TYPE_LABEL[w.type] ?? "Dompet"}</span>
        <span className="block font-display text-xl font-extrabold tabular-nums tracking-wide">{formatRupiah(w.balance)}</span>
      </span>
      {w.type !== "savings" && (
        <span className="absolute left-3 right-3 bottom-2.5 h-1.5 rounded-full bg-black/15 overflow-hidden">
          <motion.span className="block h-full rounded-full bg-white/85" initial={{ width: 0 }} animate={{ width: `${Math.max(0, (1 - used) * 100)}%` }} transition={{ duration: 0.7 }} />
        </span>
      )}
    </motion.button>
  );
}

/* ───────────── dompet terbuka ───────────── */

export function WalletPocketView({
  wallets,
  today,
  daysLeft,
  elapsed,
  onEdit,
  onCategories,
  userId,
}: {
  wallets: WalletView[];
  today: string;
  daysLeft: number;
  /** Porsi siklus yang sudah lewat (0..1), untuk lencana Hemat. */
  elapsed: number;
  onEdit: (w: WalletView) => void;
  onCategories: (w: WalletView) => void;
  userId: string;
}) {
  const [sel, setSel] = useState<string | null>(wallets[0]?.id ?? null);
  useEffect(() => {
    if (!sel || !wallets.some((w) => w.id === sel)) setSel(wallets[0]?.id ?? null);
  }, [wallets, sel]);
  const cats = useUserCategories(userId);
  const w = wallets.find((x) => x.id === sel) ?? null;
  const idx = w ? wallets.indexOf(w) : 0;
  const total = wallets.filter((x) => x.type !== "savings").reduce((s, x) => s + Math.max(0, x.balance), 0);

  return (
    <MotionConfig reducedMotion="user">
      <div data-tour="wallet-pockets" className="relative rounded-[30px] p-2.5 sm:p-3 border-2 border-[#5C2E1E] border-b-[6px] shadow-[inset_0_2px_0_rgba(255,255,255,0.2)]" style={{ background: "linear-gradient(160deg,#A65E42 0%,#8A4630 60%,#7A3D29 100%)" }}>
        {/* jahitan & pengait */}
        <span aria-hidden className="pointer-events-none absolute inset-1.5 rounded-[24px] border-2 border-dashed border-[#F5D6A8]/50" />
        <motion.span aria-hidden className="absolute -top-2 right-8 w-10 h-6 rounded-b-xl bg-[#C9A227] border-2 border-[#5C2E1E]" animate={{ rotate: [0, -4, 0] }} transition={{ duration: 3, repeat: Infinity }} style={{ transformOrigin: "50% 0%" }} />

        <div className="relative grid grid-cols-1 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] gap-3">
          {/* Kantong kartu */}
          <div className="rounded-[22px] p-2.5 sm:p-3 min-w-0" style={{ background: "linear-gradient(180deg,#6E3624 0%,#7E412C 100%)" }}>
            <div className="flex items-center justify-between gap-2 px-1 pb-2 text-[#FBE3C4]">
              <span className="font-display text-xs font-extrabold uppercase tracking-wider">Kartu dompetku</span>
              <span className="text-[11px] font-bold tabular-nums">total {formatCompactRupiah(total)}</span>
            </div>
            <LayoutGroup>
              <div className="flex flex-col">
                {wallets.map((x, i) => {
                  const on = x.id === sel;
                  const prevOn = i > 0 && wallets[i - 1].id === sel;
                  return (
                    <motion.div key={x.id} layout className={cn("relative", i === 0 ? "" : prevOn ? "mt-2" : "-mt-[88px]")} style={{ zIndex: on ? 30 : i }} transition={{ type: "spring", stiffness: 380, damping: 34 }}>
                      <AccountCard
                        w={x}
                        idx={i}
                        selected={on}
                        today={today}
                        onClick={() => {
                          soundEffects.tactileClick();
                          setSel(x.id);
                        }}
                      />
                    </motion.div>
                  );
                })}
              </div>
            </LayoutGroup>
            {/* bibir kantong */}
            <div aria-hidden className="relative -mx-2.5 sm:-mx-3 -mb-2.5 sm:-mb-3 mt-2 h-5 rounded-b-[22px] border-t-2 border-dashed border-[#F5D6A8]/50" style={{ background: "#8A4630" }} />
          </div>

          {/* Rincian kartu terpilih */}
          <AnimatePresence mode="wait" initial={false}>
            {w && <WalletDetail key={w.id} w={w} idx={idx} today={today} daysLeft={daysLeft} elapsed={elapsed} onEdit={() => onEdit(w)} onCategories={() => onCategories(w)} cats={cats} />}
          </AnimatePresence>
        </div>
      </div>
    </MotionConfig>
  );
}

function WalletDetail({
  w,
  idx,
  today,
  daysLeft,
  elapsed,
  onEdit,
  onCategories,
  cats,
}: {
  w: WalletView;
  idx: number;
  today: string;
  daysLeft: number;
  elapsed: number;
  onEdit: () => void;
  onCategories: () => void;
  cats: ReturnType<typeof useUserCategories>;
}) {
  const t = toneFor(w, idx);
  const skin = w.skin ? normalizeSkin("wallet", w.skin) : null;
  const locked = w.type === "commitment" && isWalletLocked(w, today);
  const ratio = w.allocated > 0 ? Math.max(0, w.balance) / w.allocated : 0;
  const frugal = w.type !== "savings" && w.allocated > 0 && w.spent > 0 && w.spent / w.allocated <= elapsed - 0.1;
  const perDay = daysLeft > 0 ? Math.floor(Math.max(0, w.balance) / daysLeft) : 0;
  const mood = w.balance <= 0 && w.type !== "savings" ? "oops" : frugal ? "yay" : ratio < 0.2 && w.type !== "savings" ? "think" : "idle";
  const line =
    w.type === "savings"
      ? "Brankas diisi dari tabungan wajib dan sisa uang tutup buku."
      : w.balance <= 0
      ? "Kartu ini sudah kosong. Geser saldo dari kartu lain atau tambah dananya."
      : frugal
      ? "Hemat! Pemakaianmu lebih pelan dari waktu yang berjalan."
      : `Kira-kira ${formatRupiah(perDay)} per hari untuk ${daysLeft} hari lagi.`;
  return (
    <motion.div
      initial={{ opacity: 0, x: 24, rotate: 1.5 }}
      animate={{ opacity: 1, x: 0, rotate: 0 }}
      exit={{ opacity: 0, x: -16, transition: { duration: 0.1 } }}
      transition={{ type: "spring", stiffness: 300, damping: 28 }}
      className="rounded-[22px] bg-[#FFFDF9] border-2 border-[#E6DFD2] p-3 sm:p-4 space-y-3 min-w-0"
    >
      <div className="flex items-start gap-3">
        <SkinStage bg={skin?.bg ?? "krim"} className="w-20 shrink-0 px-1 pt-4 pb-1">
          <WalletIllustration type={w.type} character={skin?.character} ratio={w.type === "savings" ? 1 : ratio} allocated={w.type === "savings" ? 1 : w.allocated} locked={locked} className="w-full" />
        </SkinStage>
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-display font-extrabold uppercase tracking-wider" style={{ color: t.to }}>
            {TYPE_LABEL[w.type] ?? "Dompet"}
          </p>
          <p className="font-display text-base font-extrabold text-[#3D352E] leading-snug truncate">{w.name}</p>
          <RollingNumber value={w.balance} prefix="Rp" isCurrency className="text-2xl text-[#3D352E]" />
          {w.type !== "savings" && (
            <p className="text-[11px] font-bold text-[#7A6E65] tabular-nums">
              dari {formatRupiah(w.allocated)} • terpakai {formatRupiah(w.spent)}
            </p>
          )}
        </div>
      </div>
      {w.type !== "savings" && <ChunkyProgressBar value={Math.min(w.spent, w.allocated)} max={Math.max(1, w.allocated)} variant={w.balance <= 0 ? "peach" : "sky"} />}
      <div className="flex items-center gap-2 rounded-2xl bg-[#F7F3EB] border-2 border-[#E6DFD2] p-2">
        <GuideCharacter expr={mood} className="w-10 h-10 shrink-0" />
        <p className="text-[11px] font-bold text-[#3D352E] leading-relaxed">{line}</p>
      </div>
      {w.type !== "savings" && w.type !== "emergency" && (
        <button type="button" onClick={onCategories} aria-label={`Atur kategori ${w.name}`} className="w-full flex flex-wrap items-center gap-1 text-left rounded-xl px-1.5 py-1 -mx-1.5 hover:bg-[#F7F3EB] cursor-pointer">
          {w.categories.length + (w.incomeCategories?.length ?? 0) === 0 ? (
            <span className="text-[11px] font-bold text-[#C83E2B]">Belum ada kategori — ketuk untuk menghubungkan</span>
          ) : (
            <>
              {w.categories.map((c) => {
                const m = cats.expense.find((x) => x.name === c);
                return (
                  <span key={c} className="inline-flex items-center gap-1 pl-0.5 pr-1.5 py-0.5 rounded-full bg-[#F7F3EB] border border-[#E6DFD2] text-[10px] font-bold text-[#3D352E]">
                    <CategoryBadge name={c} color={m?.color} icon={m?.icon} size={13} /> {c}
                  </span>
                );
              })}
              {(w.incomeCategories ?? []).map((c) => {
                const m = cats.income.find((x) => x.name === c);
                return (
                  <span key={`in-${c}`} className="inline-flex items-center gap-1 pl-0.5 pr-1.5 py-0.5 rounded-full bg-[#EFFBE6] border border-[#C3EFA4] text-[10px] font-bold text-[#2E6F00]">
                    <CategoryBadge name={c} color={m?.color} icon={m?.icon} size={13} /> +{c}
                  </span>
                );
              })}
            </>
          )}
          <GlyphInline name="pencil" className="w-3 h-3 text-[#A39A90] ml-auto" />
        </button>
      )}
      <TactileButton type="button" variant="matcha" size="md" fullWidth onClick={onEdit}>
        <GlyphInline name="wand" /> Atur Dompet
      </TactileButton>
    </motion.div>
  );
}

/* ───────────── Atur Dompet ───────────── */

export function WalletEditSheet({ userId, wallet, unallocated, onClose }: { userId: string; wallet: WalletView | null; unallocated: number; onClose: () => void }) {
  const renameWallet = useFinanceStore((s) => s.renameWallet);
  const setWalletSkin = useFinanceStore((s) => s.setWalletSkin);
  const allocate = useFinanceStore((s) => s.allocate);
  const archiveWallet = useFinanceStore((s) => s.archiveWallet);
  const [name, setName] = useState("");
  const [skin, setSkin] = useState<Skin>(normalizeSkin("wallet", undefined));
  const [amount, setAmount] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [askArchive, setAskArchive] = useState(false);

  useEffect(() => {
    if (!wallet) return;
    setName(wallet.name);
    setSkin(normalizeSkin("wallet", wallet.skin));
    setAmount(String(wallet.allocated));
    setErr(null);
    setAskArchive(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wallet?.id]);

  const canMoney = Boolean(wallet && wallet.type !== "savings" && wallet.type !== "grant");
  const min = wallet ? Math.max(0, wallet.spent) : 0;
  const max = wallet ? wallet.allocated + Math.max(0, unallocated) : 0;
  const n = toInt(amount);
  const target = Math.max(min, Math.min(max, n));
  const delta = wallet ? target - wallet.allocated : 0;
  const leftAfter = Math.max(0, unallocated - delta);
  const ratio = target > 0 ? Math.max(0, target - (wallet?.spent ?? 0)) / target : 0;
  const arch = wallet ? canArchiveWallet(wallet, wallet.spent) : { ok: false };
  const steps = useMemo(() => [0.25, 0.5, 0.75, 1].map((f) => Math.round(min + (max - min) * f)), [min, max]);

  const save = () => {
    if (!wallet) return;
    const msgs: string[] = [];
    if (name.trim() !== wallet.name) {
      const r = renameWallet(userId, wallet.id, name);
      if (!r.success) return setErr(r.message);
      msgs.push("nama");
    }
    const cur = normalizeSkin("wallet", wallet.skin);
    if (cur.character !== skin.character || cur.bg !== skin.bg) {
      const r = setWalletSkin(userId, wallet.id, skin);
      if (!r.success) return setErr(r.message);
      msgs.push("karakter");
    }
    if (canMoney && delta !== 0) {
      if (n > max) return setErr(`Paling banyak ${formatRupiah(max)}: uang yang belum dibagi hanya ${formatRupiah(unallocated)}.`);
      if (n < min) return setErr(`Paling sedikit ${formatRupiah(min)} karena sudah terpakai sebanyak itu.`);
      const r = allocate(userId, wallet.id, delta);
      if (!r.success) return setErr(r.message);
      msgs.push("jumlah dana");
    }
    soundEffects.coinChime();
    notify.success("Dompet diperbarui", msgs.length ? `Yang berubah: ${msgs.join(", ")}.` : "Tidak ada yang berubah.");
    onClose();
  };

  return (
    <CozySheet
      open={Boolean(wallet)}
      onOpenChange={(o) => !o && onClose()}
      title={wallet ? `Atur ${wallet.name}` : "Atur dompet"}
      description="Ganti nama, karakter, dan jumlah dana dompet ini."
      icon={<GlyphInline name="wand" className="w-7 h-7" />}
      maxWidthClass="md:max-w-lg"
      footer={
        <TactileButton type="button" variant="matcha" size="lg" fullWidth onClick={save}>
          Simpan Perubahan
        </TactileButton>
      }
    >
      {wallet && (
        <div className="space-y-4">
          {/* Pratinjau hidup: dompet ikut terisi saat jumlah diubah */}
          <SkinStage bg={skin.bg} className="relative px-4 pt-8 pb-3 flex items-end justify-center gap-4" rounded="rounded-3xl">
            <motion.div key={skin.character} initial={{ scale: 0.8, rotate: -6 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 300, damping: 16 }} className="w-32">
              <WalletIllustration type={wallet.type} character={skin.character} ratio={wallet.type === "savings" ? 1 : ratio} allocated={wallet.type === "savings" ? 1 : Math.max(1, target)} className="w-full" />
            </motion.div>
            <div className="pb-2 min-w-0">
              <p className="font-display text-base font-extrabold leading-tight truncate max-w-[10rem]">{name.trim() || "Tanpa nama"}</p>
              {canMoney && <p className="font-display text-lg font-extrabold tabular-nums">{formatRupiah(target)}</p>}
            </div>
          </SkinStage>

          {/* 1. Nama */}
          <div>
            <label htmlFor="wallet-name" className="flex items-center gap-1.5 text-xs font-display font-extrabold text-[#7A6E65] mb-1">
              <span className="w-5 h-5 rounded-full bg-[#58CC02] text-white grid place-items-center text-[10px]">1</span> Nama dompet
            </label>
            <input
              id="wallet-name"
              type="text"
              maxLength={MAX_WALLET_NAME}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setErr(null);
              }}
              disabled={wallet.type === "grant"}
              className="w-full px-3.5 py-2.5 rounded-2xl border-2 border-[#E6DFD2] bg-white focus:border-[#58CC02] focus:outline-none font-display font-extrabold text-sm"
            />
          </div>

          {/* 2. Karakter */}
          <div>
            <p className="flex items-center gap-1.5 text-xs font-display font-extrabold text-[#7A6E65] mb-1.5">
              <span className="w-5 h-5 rounded-full bg-[#58CC02] text-white grid place-items-center text-[10px]">2</span> Karakter &amp; warna
            </p>
            <div className="flex gap-2 overflow-x-auto pb-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {WALLET_CHARACTERS.map((c) => {
                const on = skin.character === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => {
                      soundEffects.tactileClick();
                      setSkin((s) => ({ ...s, character: c.id }));
                    }}
                    className={cn("shrink-0 w-20 rounded-2xl border-2 px-1.5 pt-2 pb-1 flex flex-col items-center cursor-pointer", on ? "bg-white border-[#58CC02] border-b-[4px] border-b-[#46A302]" : "bg-[#F7F3EB] border-[#E6DFD2]")}
                  >
                    <span className="w-14 block pointer-events-none">
                      <WalletIllustration ratio={0.6} character={c.id} className="w-full" animated={false} />
                    </span>
                    <span className="text-[10px] font-display font-extrabold text-[#3D352E] leading-tight text-center truncate w-full">{c.label}</span>
                  </button>
                );
              })}
            </div>
            <div className="mt-1.5 flex gap-1.5 flex-wrap" role="group" aria-label="Warna latar">
              {SKIN_BACKGROUNDS.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  aria-pressed={skin.bg === b.id}
                  aria-label={b.label}
                  title={b.label}
                  onClick={() => setSkin((s) => ({ ...s, bg: b.id }))}
                  style={{ background: b.css }}
                  className={cn("w-8 h-8 rounded-full border-2 cursor-pointer", skin.bg === b.id ? "border-[#3D352E] scale-110" : "border-[#E6DFD2]")}
                />
              ))}
            </div>
          </div>

          {/* 3. Jumlah dana */}
          {canMoney && (
            <div className="space-y-2">
              <p className="flex items-center gap-1.5 text-xs font-display font-extrabold text-[#7A6E65]">
                <span className="w-5 h-5 rounded-full bg-[#58CC02] text-white grid place-items-center text-[10px]">3</span> Jumlah dana bulan ini
              </p>
              <input
                type="range"
                min={min}
                max={Math.max(min, max)}
                step={1000}
                value={target}
                onChange={(e) => {
                  setAmount(e.target.value);
                  setErr(null);
                }}
                aria-label="Geser jumlah dana"
                className="w-full accent-[#58CC02] cursor-pointer"
              />
              <MoneyInput value={amount} onChange={(v) => { setAmount(v); setErr(null); }} />
              <div className="flex gap-1.5 flex-wrap">
                {steps.map((v, k) => (
                  <button key={k} type="button" onClick={() => setAmount(String(v))} className="px-2 py-1 rounded-lg bg-[#F7F3EB] border border-[#E6DFD2] text-[11px] font-display font-extrabold tabular-nums cursor-pointer hover:bg-white">
                    {k === 3 ? "Maks " : ""}
                    {formatCompactRupiah(v)}
                  </button>
                ))}
              </div>
              {/* Ke mana uangnya: sisa budget sebelum vs sesudah */}
              <div className="rounded-2xl bg-[#EEF8FF] border-2 border-[#BCE3FF] p-2.5 text-[11px] font-bold text-[#1B4F7A] space-y-1">
                <p className="flex justify-between gap-2 tabular-nums">
                  <span>Uang belum dibagi sekarang</span>
                  <span>{formatRupiah(unallocated)}</span>
                </p>
                <p className="flex justify-between gap-2 tabular-nums">
                  <span>{delta >= 0 ? "Masuk ke dompet ini" : "Kembali ke uang belum dibagi"}</span>
                  <span className={delta >= 0 ? "text-[#C83E2B]" : "text-[#2E6F00]"}>
                    {delta >= 0 ? "-" : "+"}
                    {formatRupiah(Math.abs(delta))}
                  </span>
                </p>
                <p className="flex justify-between gap-2 tabular-nums font-extrabold border-t border-[#BCE3FF] pt-1">
                  <span>Sisa belum dibagi</span>
                  <span>{formatRupiah(leftAfter)}</span>
                </p>
                <p className="text-[10px] text-[#5E7A92]">
                  Batas: {formatRupiah(min)} (sudah terpakai) sampai {formatRupiah(max)}.
                </p>
              </div>
            </div>
          )}

          {err && (
            <p role="alert" className="text-xs font-bold text-[#C83E2B]">
              {err}
            </p>
          )}

          {arch.ok && wallet.key !== "food" && wallet.type !== "savings" && (
            <div className="pt-2 border-t-2 border-dashed border-[#E6DFD2] flex items-center justify-between gap-2">
              {askArchive ? (
                <>
                  <span className="text-[11px] font-bold text-[#7A6E65]">Arsipkan? Dananya kembali ke uang belum dibagi.</span>
                  <span className="flex gap-1.5 shrink-0">
                    <TactileButton type="button" variant="white" size="sm" onClick={() => setAskArchive(false)}>
                      Batal
                    </TactileButton>
                    <TactileButton
                      type="button"
                      variant="peach"
                      size="sm"
                      onClick={() => {
                        const r = archiveWallet(userId, wallet.id);
                        notify.result(r, "Dompet diarsipkan", "Belum bisa diarsipkan");
                        if (r.success) onClose();
                      }}
                    >
                      Ya, Arsipkan
                    </TactileButton>
                  </span>
                </>
              ) : (
                <button type="button" onClick={() => setAskArchive(true)} className="text-[11px] font-bold text-[#7A6E65] underline cursor-pointer">
                  Arsipkan dompet ini
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </CozySheet>
  );
}

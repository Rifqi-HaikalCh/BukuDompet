"use client";

/**
 * Dompet & Celengan (V5.6.1 → V6.0) — halaman di Jalur Kas: dompet, celengan/brankas, dan kebutuhan darurat.
 * V6.0:
 *  - Menu bergambar beranimasi (sama dengan menu Jurnal Kas).
 *  - Kartu "Uang aman hari ini" & "Target Bulananku" dihapus dari halaman ini (sudah ada di Jurnal Kas).
 *  - Dompet tampil sebagai dompet kulit terbuka berisi kartu rekening (`WalletPocketView`), diatur lewat
 *    `WalletEditSheet` (nama, karakter, jumlah dana).
 *  - Celengan tampil di Rak Celengan.
 *  - Tutorial Dompet & Celengan bersuara (Kak Lumi).
 * Semua angka dari `useFinanceContext` (sama dengan Laci Catat dan panel Supervisor).
 */
import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { CozyCard, ChunkyProgressBar, RollingNumber, TactileButton, formatRupiah } from "@/components/ui/CozyPrimitives";
import { HubMenuArt } from "@/components/wallet/HubMenuArt";
import { WalletEditSheet, WalletPocketView } from "@/components/wallet/WalletPockets";
import { TutorialButton, TutorialTour, useTutorial, type TourStep } from "@/components/tutorial/TutorialTour";
import { MoneyInput, toInt } from "@/components/ui/MoneyInput";
import { GlyphInline } from "@/components/illustrations/GlyphIcons";
import { GrantRequestSheet, GrantSettleSheet } from "@/components/user/GrantRequestSheet";
import { MonthlyClosingModal } from "@/components/user/MonthlyClosingModal";
import { SavingsVaultPanel } from "@/components/user/SavingsVaultModal";
import { WalletIllustration } from "@/components/wallet/WalletIllustration";
import { SkinStage } from "@/components/wallet/CharacterSkins";
import { normalizeSkin } from "@/lib/skins";
import { WalletOpenWizard } from "@/components/wallet/WalletOpenWizard";
import { SectionTitle, TransferSheet } from "@/components/wallet/WalletSheets";
import { CategoryManagerSheet, WalletCategorySheet } from "@/components/wallet/CategorySheets";
import { useBukuDompetStore } from "@/store/useBukuDompetStore";
import { useFinanceStore } from "@/store/useFinanceStore";
import { useEnsureWallets, useFinanceContext } from "@/lib/use-finance";
import { openFriendDebts, hoursLeft, isCoolingDone } from "@/lib/finance/habits";
import { pendingClosureKey } from "@/lib/finance/closing";
import { isDateInCycle } from "@/lib/finance/cycle";
import { WALLET_PRESETS } from "@/lib/finance/wallets";
import { MAX_CUSTOM_WALLETS } from "@/lib/finance/opening";
import { localDateStr } from "@/lib/dates";
import { fireCozyConfetti, soundEffects } from "@/lib/sound-effects";
import { notify } from "@/lib/notify";
import { cn } from "@/lib/utils";
import type { WalletView } from "@/lib/finance/context";
import type { FinTx, GrantRequest } from "@/lib/finance/types";

export type HubTab = "dompet" | "celengan" | "darurat";

const GRANT_STATUS: Record<string, { label: string; tone: string }> = {
  pending: { label: "Menunggu Supervisor", tone: "bg-[#FFF3C4] text-[#8A6A00]" },
  disbursed: { label: "Sudah cair", tone: "bg-[#EFFBE6] text-[#46A302]" },
  rejected: { label: "Ditolak", tone: "bg-[#FFF0F0] text-[#C83E2B]" },
  settled: { label: "Selesai", tone: "bg-[#EEF8FF] text-[#1E88E5]" },
};

const HUB_MENU: { id: HubTab; label: string; hint: string; tone: string }[] = [
  { id: "dompet", label: "Dompet", hint: "Kartu tiap kantong uang", tone: "bg-[#EEF8FF] border-[#9BD3FF] border-b-[#38B6FF]" },
  { id: "celengan", label: "Celengan", hint: "Rak celengan impian", tone: "bg-[#FFF3F5] border-[#FFC2CF] border-b-[#FF8FA3]" },
  { id: "darurat", label: "Darurat", hint: "Ajukan dana mendadak", tone: "bg-[#FFFBEB] border-[#FDE08D] border-b-[#F5C84C]" },
];

/** Tiga langkah pengajuan: diajukan → disetujui/cair → selesai. */
function GrantStepper({ status }: { status: string }) {
  const idx = status === "pending" ? 0 : status === "disbursed" ? 1 : status === "settled" ? 2 : 0;
  const rejected = status === "rejected";
  const steps = ["Diajukan", "Cair", "Selesai"];
  return (
    <ol className="flex items-center gap-1.5" aria-label="Tahap pengajuan">
      {steps.map((s, i) => {
        const done = !rejected && i <= idx;
        return (
          <li key={s} className="flex items-center gap-1.5 min-w-0">
            <motion.span
              initial={false}
              animate={{ scale: done && i === idx ? [1, 1.25, 1] : 1 }}
              transition={{ duration: 0.6 }}
              className={cn("w-5 h-5 rounded-full border-2 grid place-items-center text-[10px] font-extrabold", done ? "bg-[#58CC02] border-[#46A302] text-white" : rejected && i === 0 ? "bg-[#FF8B7B] border-[#FF4B4B] text-white" : "bg-white border-[#E6DFD2] text-[#7A6E65]")}
            >
              {rejected && i === 0 ? "✕" : done ? "✓" : i + 1}
            </motion.span>
            <span className="text-[11px] font-bold text-[#7A6E65] truncate">{s}</span>
            {i < steps.length - 1 && <span className={cn("w-4 h-0.5 rounded", done && i < idx ? "bg-[#58CC02]" : "bg-[#E6DFD2]")} />}
          </li>
        );
      })}
    </ol>
  );
}

export function WalletHub({ userId, initialTab = "dompet", heading }: { userId: string; initialTab?: HubTab; /** V6.1: judul halaman; tombol Tutorial ditaruh sejajar di kanannya. */ heading?: { title: string; subtitle?: string } }) {
  useEnsureWallets(userId, true);
  const ctx = useFinanceContext(userId);
  const profile = useBukuDompetStore((s) => s.profiles.find((p) => p.id === userId));
  const txs = useBukuDompetStore((s) => s.transactions) as unknown as FinTx[];
  const autoSplit = useFinanceStore((s) => s.autoSplit);
  const wishlistAll = useFinanceStore((s) => s.wishlistItems);
  const grantsAll = useFinanceStore((s) => s.grantRequests);
  const loansAll = useFinanceStore((s) => s.vaultLoans);
  const closings = useFinanceStore((s) => s.monthlyClosings);
  const resolveWishlist = useFinanceStore((s) => s.resolveWishlist);
  const markReimbursed = useFinanceStore((s) => s.markReimbursed);
  const repayLoan = useFinanceStore((s) => s.repayVaultLoan);

  const [tab, setTab] = useState<HubTab>(initialTab);
  const [editFor, setEditFor] = useState<WalletView | null>(null);
  const [hot, setHot] = useState<HubTab | null>(null);
  const [catFor, setCatFor] = useState<WalletView | null>(null);
  const [catManagerOpen, setCatManagerOpen] = useState(false);
  const currentRole = useBukuDompetStore((s) => s.currentRole);
  const [transferOpen, setTransferOpen] = useState(false);
  const [wizardOpen, setWizardOpen] = useState(false);
  const [grantOpen, setGrantOpen] = useState(false);
  const [settle, setSettle] = useState<GrantRequest | null>(null);
  const [closeKey, setCloseKey] = useState<string | null>(null);
  const [repayAmount, setRepayAmount] = useState<Record<string, string>>({});
  const [now, setNow] = useState(() => new Date().toISOString());
  const [, setPulse] = useState<Record<string, number>>({});
  const prevAlloc = useRef<Record<string, number>>({});

  useEffect(() => setTab(initialTab), [initialTab]);
  useEffect(() => {
    const t = window.setInterval(() => setNow(new Date().toISOString()), 60_000);
    return () => window.clearInterval(t);
  }, []);

  // koin melompat setiap kali alokasi dompet bertambah
  useEffect(() => {
    if (!ctx) return;
    const next: Record<string, number> = {};
    const bump: string[] = [];
    for (const w of ctx.wallets) {
      next[w.id] = w.allocated;
      const before = prevAlloc.current[w.id];
      if (before !== undefined && w.allocated > before) bump.push(w.id);
    }
    prevAlloc.current = next;
    if (bump.length) {
      soundEffects.coinChime();
      setPulse((p) => {
        const c = { ...p };
        for (const id of bump) c[id] = (c[id] ?? 0) + 1;
        return c;
      });
    }
  }, [ctx]);

  const today = localDateStr();
  const startDay = ctx?.budget.cycleStartDay ?? 1;
  const pendingKey = useMemo(
    () =>
      pendingClosureKey({
        today,
        startDay,
        closings,
        userId,
        hasActivityIn: (key) => txs.some((t) => t.user_id === userId && isDateInCycle(t.transaction_date, key, startDay)),
      }),
    [today, startDay, closings, userId, txs],
  );
  const debts = useMemo(() => openFriendDebts(txs, userId), [txs, userId]);
  const wishlist = wishlistAll.filter((w) => w.userId === userId && w.status === "cooling");
  const grants = grantsAll.filter((g) => g.userId === userId && g.status !== "settled");
  const loans = loansAll.filter((l) => l.userId === userId && l.status === "open");

  // Tutorial Dompet & Celengan: muncul sekali untuk pengguna kas (bisa diputar ulang dari tombol Tutorial).
  const tour = useTutorial(`dompet-${userId}`, currentRole === "user" && Boolean(ctx), 900);
  const toDompet = () => setTab("dompet");
  const tourSteps: TourStep[] = [
    { title: "Dompet & Celengan", text: "Di sini uang bulananmu dibagi ke beberapa dompet, ditabung di celengan, dan dana darurat diajukan. Yuk kutunjukkan!", mood: "yay" },
    { target: '[data-tour="hub-menu"]', before: toDompet, title: "Tiga menu", text: "Dompet untuk kantong uang harian, Celengan untuk impian, Darurat untuk kebutuhan mendadak di luar uang bulanan.", mood: "wow" },
    { target: '[data-tour="hub-unallocated"]', before: toDompet, title: "Uang belum dibagi", text: "Ini sisa uang bulanan yang belum masuk dompet mana pun. Bagi Otomatis membaginya sesuai rekomendasi, Geser Saldo memindahkan uang antar dompet.", mood: "think" },
    { target: '[data-tour="wallet-pockets"]', before: toDompet, title: "Dompet terbuka", text: "Setiap dompet adalah satu kartu rekening di kantong. Ketuk kartunya untuk menariknya keluar dan melihat saldo, pemakaian, dan kategorinya.", mood: "wow" },
    { target: '[data-tour="wallet-pockets"]', before: toDompet, title: "Atur Dompet", text: "Tombol Atur Dompet untuk mengganti nama, karakter, dan jumlah dananya. Jumlahnya dibatasi sisa uang yang belum dibagi.", mood: "idle" },
    { target: '[data-tour="piggy-shelf"]', before: () => setTab("celengan"), title: "Rak celengan", text: "Setiap celengan impian berdiri di rak ini. Ketuk celengan untuk menabung. Uangnya diambil dari jatah tabungan atau sisa dompet, jadi alurnya jelas.", mood: "yay" },
    { target: '[data-tour="hub-darurat"]', before: () => setTab("darurat"), title: "Kebutuhan darurat", text: "Butuh uang mendadak untuk kuliah atau kegiatan? Ajukan di sini. Setelah cair, belanja dengan kategori itu otomatis dibayar dari dana darurat.", mood: "ask" },
    { before: toDompet, title: "Selesai!", text: "Sekarang kamu tahu ke mana setiap rupiah pergi. Tombol Tutorial bisa memutar ulang penjelasanku kapan saja.", mood: "yay" },
  ];

  if (!ctx || !profile) return null;
  const spentOnGrant = (g: GrantRequest) => ctx.grantWallets.find((w) => w.linkedGrantId === g.id)?.spent ?? 0;

  const hasWallets = ctx.wallets.some((w) => w.type !== "savings") || ctx.wallets.length > 0;
  const elapsed = Math.min(1, Math.max(0, (ctx.cycle.totalDays - ctx.cycle.daysLeft + 1) / Math.max(1, ctx.cycle.totalDays)));
  const customCount = ctx.wallets.filter((w) => w.key.startsWith("c-")).length;
  const canAdd = WALLET_PRESETS.some((p) => !ctx.wallets.some((w) => w.key === p.key)) || customCount < MAX_CUSTOM_WALLETS;
  const livePending = grants.filter((g) => g.status === "pending").length;

  const badge: Record<HubTab, number> = { dompet: 0, celengan: loans.length, darurat: livePending };

  return (
    <section aria-label="Dompet dan celengan" className="space-y-4">
      <MotionConfig reducedMotion="user">
        {pendingKey && (
          <CozyCard tone="honey" className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="font-display text-sm font-extrabold text-[#3D352E]">Saatnya tutup buku</p>
              <p className="text-xs font-bold text-[#7A6E65]">Siklus {pendingKey} belum ditutup. Bagi sisa uangmu dulu.</p>
            </div>
            <TactileButton type="button" variant="honey" size="sm" onClick={() => setCloseKey(pendingKey)}>
              Tutup Buku
            </TactileButton>
          </CozyCard>
        )}

        <div className={cn("flex items-start gap-3 min-w-0", heading ? "justify-between" : "justify-end mb-2")}>
          {heading && (
            <div className="min-w-0">
              <h1 className="font-display text-xl sm:text-2xl font-extrabold text-[#3D352E] leading-snug">{heading.title}</h1>
              {heading.subtitle && <p className="text-xs font-bold text-[#7A6E65] leading-snug">{heading.subtitle}</p>}
            </div>
          )}
          <TutorialButton
            className="shrink-0"
            onClick={() => {
              setTab("dompet");
              tour.replay();
            }}
          />
        </div>
        <TutorialTour open={tour.open} steps={tourSteps} title="Tutorial Dompet" onExit={tour.exit} onFinish={tour.finish} />

        {/* Menu bergambar (sepadan dengan menu Jurnal Kas) */}
        <div role="tablist" aria-label="Menu dompet dan celengan" className="grid grid-cols-3 gap-2 sm:gap-2.5" data-tour="hub-menu">
          {HUB_MENU.map((m) => {
            const on = tab === m.id;
            return (
              <button
                key={m.id}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => {
                  soundEffects.tactileClick();
                  setTab(m.id);
                }}
                onPointerEnter={() => setHot(m.id)}
                onPointerLeave={() => setHot((h) => (h === m.id ? null : h))}
                onFocus={() => setHot(m.id)}
                onBlur={() => setHot((h) => (h === m.id ? null : h))}
                className={cn(
                  "relative flex flex-col sm:flex-row items-center gap-1 sm:gap-3 text-center sm:text-left rounded-3xl border-2 border-b-[6px] px-1.5 sm:px-4 py-2.5 cursor-pointer transition-transform min-w-0",
                  "focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-[#38B6FF] active:border-b-[2px] active:translate-y-[4px]",
                  on ? cn(m.tone, "-translate-y-1") : "bg-white border-[#E6DFD2] border-b-[#D4C9B4] hover:bg-[#FFFDF9]"
                )}
              >
                {on && <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 sm:left-4 sm:translate-x-0 px-2 py-0.5 rounded-full bg-[#3D352E] text-white font-display text-[9px] font-extrabold uppercase tracking-wider whitespace-nowrap">Dibuka</span>}
                {badge[m.id] > 0 && <span className="absolute -top-1.5 -right-1.5 min-w-5 h-5 px-1 rounded-full bg-[#FF4B4B] border-2 border-white text-white text-[10px] font-extrabold grid place-items-center">{badge[m.id]}</span>}
                <HubMenuArt id={m.id} active={on || hot === m.id} className="w-12 h-12 sm:w-16 sm:h-16 shrink-0" />
                <span className="min-w-0">
                  <span className="block font-display text-sm sm:text-lg font-extrabold text-[#3D352E] leading-tight">{m.label}</span>
                  <span className="hidden sm:block text-[11px] font-bold text-[#5E544B] leading-snug">{m.hint}</span>
                </span>
              </button>
            );
          })}
        </div>

        <AnimatePresence mode="wait" initial={false}>
          {tab === "dompet" && (
            <motion.div key="dompet" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="space-y-4">
              {!hasWallets ? (
                <CozyCard tone="white" className="text-center space-y-3">
                  <div className="w-40 mx-auto">
                    <WalletIllustration ratio={0.4} open className="w-full" label="Dompet menunggumu" />
                  </div>
                  <p className="font-display text-base font-extrabold text-[#3D352E]">Yuk, buka dompet pertamamu!</p>
                  <p className="text-xs font-bold text-[#7A6E65]">Bagi uang bulananmu ke beberapa dompet: ikuti rekomendasi sistem atau atur sendiri. Supervisor bisa ikut melihat.</p>
                  <TactileButton type="button" variant="matcha" size="lg" fullWidth onClick={() => setWizardOpen(true)}>
                    <GlyphInline name="plus" /> Buka Dompet
                  </TactileButton>
                </CozyCard>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2" data-tour="hub-unallocated">
                    <div className="flex items-center gap-2 min-w-0">
                      <motion.span className="w-9 h-9 rounded-2xl bg-[#FFFBEB] border-2 border-[#FDE08D] grid place-items-center" animate={ctx.unallocated > 0 ? { rotate: [0, -10, 10, 0] } : undefined} transition={{ duration: 1.6, repeat: Infinity, repeatDelay: 1.5 }}>
                        <GlyphInline name="coin" className="w-5 h-5" />
                      </motion.span>
                      <span className="min-w-0">
                        <span className="block text-[11px] font-bold text-[#7A6E65]">Uang belum dibagi • siklus {ctx.cycle.key}</span>
                        <span className="block font-display text-base font-extrabold tabular-nums text-[#3D352E]">{formatRupiah(ctx.unallocated)}</span>
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <TactileButton type="button" variant="white" size="sm" disabled={ctx.unallocated <= 0} onClick={() => notify.result(autoSplit(userId), "Uang dibagi", "Belum bisa dibagi")}>
                        <GlyphInline name="wand" /> Bagi Otomatis
                      </TactileButton>
                      <TactileButton type="button" variant="white" size="sm" onClick={() => setTransferOpen(true)}>
                        <GlyphInline name="swap" /> Geser Saldo
                      </TactileButton>
                      <TactileButton type="button" variant="white" size="sm" onClick={() => setCatManagerOpen(true)}>
                        <GlyphInline name="tag" /> Kategori
                      </TactileButton>
                      {canAdd && (
                        <TactileButton type="button" variant="matcha" size="sm" onClick={() => setWizardOpen(true)}>
                          <GlyphInline name="plus" /> Tambah
                        </TactileButton>
                      )}
                    </div>
                  </div>
                  <WalletPocketView wallets={ctx.wallets} today={today} daysLeft={ctx.cycle.daysLeft} elapsed={elapsed} onEdit={setEditFor} onCategories={setCatFor} userId={userId} />
                </>
              )}

              {debts.length > 0 && (
                <CozyCard tone="peach" className="space-y-2">
                  <SectionTitle icon="users">Utang Patungan Teman</SectionTitle>
                  <p className="text-xs font-bold text-[#7A6E65]">Belum diganti: {formatRupiah(ctx.friendDebt)} (tidak dihitung sebagai boros).</p>
                  <ul className="space-y-2">
                    {debts.map((d) => (
                      <li key={d.id} className="flex items-center justify-between gap-2 rounded-2xl bg-white border-2 border-[#FFCDC6] p-2.5">
                        <div className="min-w-0">
                          <p className="truncate font-display text-xs font-extrabold text-[#3D352E]">{d.title}</p>
                          <p className="text-[11px] font-bold text-[#7A6E65] tabular-nums">{formatRupiah(Number(d.total_amount))}</p>
                        </div>
                        <TactileButton type="button" variant="matcha" size="sm" onClick={() => notify.result(markReimbursed(d.id), "Uang kembali", "Belum bisa")}>
                          Sudah Diganti
                        </TactileButton>
                      </li>
                    ))}
                  </ul>
                </CozyCard>
              )}

              {wishlist.length > 0 && (
                <CozyCard tone="taro" className="space-y-2">
                  <SectionTitle icon="clock">Daftar Tunggu 48 Jam</SectionTitle>
                  <ul className="space-y-2">
                    {wishlist.map((w) => {
                      const done = isCoolingDone(w, now);
                      const left = Math.ceil(hoursLeft(w, now));
                      return (
                        <li key={w.id} className="rounded-2xl bg-white border-2 border-[#E2C6FF] p-2.5 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <p className="truncate font-display text-xs font-extrabold text-[#3D352E]">{w.title}</p>
                            <span className="font-display text-xs font-extrabold tabular-nums text-[#3D352E]">{formatRupiah(w.amount)}</span>
                          </div>
                          <p className="text-[11px] font-bold text-[#7A6E65]">{done ? "Masa tunggu selesai. Masih mau beli?" : `Pikirkan lagi ${left} jam. Batal setelah itu dapat bonus.`}</p>
                          <div className="flex gap-2">
                            <TactileButton type="button" variant="matcha" size="sm" disabled={!done} onClick={() => notify.result(resolveWishlist(w.id, "bought"), "Boleh dibeli", "Belum bisa")}>
                              Tetap Beli
                            </TactileButton>
                            <TactileButton
                              type="button"
                              variant="white"
                              size="sm"
                              onClick={() => {
                                const res = resolveWishlist(w.id, "cancelled");
                                if (res.success) fireCozyConfetti("normal");
                                notify.result(res, "Dibatalkan", "Belum bisa");
                              }}
                            >
                              Batal Beli
                            </TactileButton>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </CozyCard>
              )}
            </motion.div>
          )}

          {tab === "celengan" && (
            <motion.div key="celengan" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="space-y-4">
              {ctx.vault && (
                <CozyCard tone="sky" className="flex items-center gap-3">
                  <SkinStage bg={normalizeSkin("wallet", ctx.vault.skin).bg} className="w-24 shrink-0 px-1.5 pt-5 pb-1.5">
                    <WalletIllustration type="savings" character={ctx.vault.skin ? normalizeSkin("wallet", ctx.vault.skin).character : undefined} ratio={1} className="w-full" label="Brankas Tabungan" />
                  </SkinStage>
                  <div className="min-w-0">
                    <p className="font-display text-sm font-extrabold text-[#3D352E]">Brankas Tabungan</p>
                    <RollingNumber value={ctx.vault.allocated} prefix="Rp" isCurrency className="text-xl text-[#3D352E]" />
                    <p className="text-[11px] font-bold text-[#7A6E65]">Tabungan wajib bulan ini, tidak terhitung sebagai pengeluaran.</p>
                  </div>
                </CozyCard>
              )}
              <SavingsVaultPanel profile={profile} active={tab === "celengan"} />
              {loans.length > 0 && (
                <CozyCard tone="sky" className="space-y-2">
                  <SectionTitle icon="shield_check">Pinjaman dari Celengan</SectionTitle>
                  <ul className="space-y-2">
                    {loans.map((l) => {
                      const left = Math.max(0, l.recoveryTarget - l.recovered);
                      return (
                        <li key={l.id} className="rounded-2xl bg-white border-2 border-[#BCE3FF] p-2.5 space-y-2">
                          <p className="font-display text-xs font-extrabold text-[#3D352E]">{l.reason}</p>
                          {l.needsApproval && !l.approvedBy ? (
                            <p className="text-[11px] font-bold text-[#7A6E65]">Menunggu persetujuan Supervisor.</p>
                          ) : (
                            <>
                              <ChunkyProgressBar value={l.recovered} max={Math.max(1, l.recoveryTarget)} variant="sky" />
                              <p className="text-[11px] font-bold text-[#7A6E65] tabular-nums">
                                Dikembalikan {formatRupiah(l.recovered)} dari {formatRupiah(l.recoveryTarget)}
                              </p>
                              <div className="flex items-end gap-2">
                                <MoneyInput className="flex-1" value={repayAmount[l.id] ?? ""} onChange={(v) => setRepayAmount((p) => ({ ...p, [l.id]: v }))} placeholder={String(left)} />
                                <TactileButton
                                  type="button"
                                  variant="matcha"
                                  size="sm"
                                  onClick={() => {
                                    const res = repayLoan(l.id, toInt(repayAmount[l.id] ?? "") || left);
                                    notify.result(res, "Pinjaman dicicil", "Belum bisa");
                                    if (res.success) setRepayAmount((p) => ({ ...p, [l.id]: "" }));
                                  }}
                                >
                                  Kembalikan
                                </TactileButton>
                              </div>
                            </>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </CozyCard>
              )}
            </motion.div>
          )}

          {tab === "darurat" && (
            <motion.div key="darurat" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="space-y-3">
              <CozyCard tone="honey" className="space-y-2" data-tour="hub-darurat">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-display text-sm font-extrabold text-[#3D352E]">Ajukan kebutuhan darurat diluar uang bulanan</p>
                  <GlyphInline name="gift" className="w-6 h-6 shrink-0" />
                </div>
                <p className="text-xs font-bold text-[#7A6E65]">Untuk keperluan mendadak yang tidak ada di anggaran bulanan (obat, tugas kampus, perbaikan). Uangnya tidak memotong jatah dompetmu.</p>
                <TactileButton type="button" variant="honey" size="md" fullWidth onClick={() => setGrantOpen(true)}>
                  <GlyphInline name="plus" /> Ajukan Sekarang
                </TactileButton>
                {livePending > 0 && <p className="text-[11px] font-extrabold text-[#8A6A00]">{livePending} pengajuan menunggu keputusan Supervisor.</p>}
              </CozyCard>
              {grants.length === 0 ? (
                <p className="text-xs font-bold text-[#7A6E65] text-center">Belum ada pengajuan.</p>
              ) : (
                <ul className="space-y-2">
                  {grants.map((g) => {
                    const st = GRANT_STATUS[g.status] ?? GRANT_STATUS.pending;
                    const wallet = ctx.grantWallets.find((w) => w.linkedGrantId === g.id);
                    return (
                      <li key={g.id}>
                        <CozyCard tone="white" className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <p className="truncate font-display text-sm font-extrabold text-[#3D352E]">{g.title}</p>
                            <span className={cn("shrink-0 px-2 py-0.5 rounded-full text-[11px] font-extrabold", st.tone)}>{st.label}</span>
                          </div>
                          <GrantStepper status={g.status} />
                          <p className="text-xs font-bold text-[#7A6E65] tabular-nums">
                            Diminta {formatRupiah(g.requestedAmount)}
                            {g.approvedAmount !== undefined ? ` • disetujui ${formatRupiah(g.approvedAmount)}` : ""}
                          </p>
                          {g.status === "disbursed" && (
                            <p className="text-[11px] font-bold text-[#5B2A86] rounded-xl bg-[#F4EEFF] px-2 py-1">
                              Belanja kategori <b>{g.category}</b> otomatis dibayar dari dana ini.
                            </p>
                          )}
                          {g.status === "rejected" && g.rejectReason && <p className="text-xs font-bold text-[#C83E2B]">{g.rejectReason}</p>}
                          {g.supervisorNote && <p className="text-xs font-bold text-[#7A6E65]">Catatan: {g.supervisorNote}</p>}
                          {g.status === "disbursed" && wallet && (
                            <>
                              <ChunkyProgressBar value={Math.min(wallet.spent, wallet.allocated)} max={Math.max(1, wallet.allocated)} variant="taro" />
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[11px] font-bold text-[#7A6E65]">Sisa {formatRupiah(wallet.balance)}</span>
                                <TactileButton type="button" variant="matcha" size="sm" onClick={() => setSettle(g)}>
                                  Selesaikan
                                </TactileButton>
                              </div>
                            </>
                          )}
                        </CozyCard>
                      </li>
                    );
                  })}
                </ul>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </MotionConfig>

      <WalletEditSheet userId={userId} wallet={editFor ? ctx.wallets.find((w) => w.id === editFor.id) ?? null : null} unallocated={ctx.unallocated} onClose={() => setEditFor(null)} />
      <TransferSheet userId={userId} open={transferOpen} wallets={ctx.wallets} onOpenChange={setTransferOpen} />
      <WalletCategorySheet userId={userId} wallet={catFor} onClose={() => setCatFor(null)} />
      <CategoryManagerSheet userId={userId} open={catManagerOpen} onOpenChange={setCatManagerOpen} />
      <WalletOpenWizard userId={userId} open={wizardOpen} onOpenChange={setWizardOpen} ctx={ctx} />
      <GrantRequestSheet open={grantOpen} onOpenChange={setGrantOpen} userId={userId} />
      <GrantSettleSheet grant={settle} spent={settle ? spentOnGrant(settle) : 0} onOpenChange={(o) => !o && setSettle(null)} />
      <MonthlyClosingModal open={Boolean(closeKey)} onOpenChange={(o) => !o && setCloseKey(null)} userId={userId} cycleKey={closeKey ?? undefined} />
    </section>
  );
}

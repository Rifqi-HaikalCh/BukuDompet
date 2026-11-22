"use client";

/**
 * Panel keuangan Supervisor untuk satu anak. V6.1: dipecah per menu Pemantauan (`part`), satu topik per halaman:
 *  - tindakan : persetujuan (uang masuk, kebutuhan darurat, pinjam celengan) + kabar yang bisa ditandai sudah dibaca
 *  - anggaran : uang bulanan & tabungan wajib, catat uang masuk, riwayat tutup buku
 *  - dompet   : saldo tiap dompet (yang paling sering dipakai di atas) + dana darurat aktif
 *  - celengan : celengan impian anak (yang paling sering diisi di atas)
 */
import React, { useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { ChunkyProgressBar, RollingNumber, TactileButton, formatRupiah } from "@/components/ui/CozyPrimitives";
import { CozySheet } from "@/components/ui/CozySheet";
import { FIELD_CLASS, MoneyInput, toInt } from "@/components/ui/MoneyInput";
import { GlyphInline } from "@/components/illustrations/GlyphIcons";
import { LumiSection, type SectionArtId } from "@/components/ui/LumiSection";
import { BudgetConfigSheet } from "@/components/supervisor/BudgetConfigSheet";
import { AllClearCheck, BudgetExplainer, CycleDays, HowItWorks, SpendMeter } from "@/components/supervisor/SupervisorVisuals";
import { useUnreadNews } from "@/components/supervisor/SupervisorMenu";
import { WalletIllustration, moodOf } from "@/components/wallet/WalletIllustration";
import { useSupervisorInbox } from "@/lib/use-supervisor-inbox";
import { fireCozyConfetti, soundEffects } from "@/lib/sound-effects";
import type { WalletView } from "@/lib/finance/context";
import type { ProfileData } from "@/store/useBukuDompetStore";
import type { TransactionRecord } from "@/lib/spending-detective";
import { useFinanceStore, type IncomeDecisionNeeded } from "@/store/useFinanceStore";
import { useFinanceContext, useEnsureWallets } from "@/lib/use-finance";
import { ROLLOVER_POLICIES } from "@/lib/finance/budget";
import { notify } from "@/lib/notify";
import { shortDateLabel } from "@/lib/dates";
import { cn } from "@/lib/utils";
import type { FinTx, GrantRequest } from "@/lib/finance/types";
import { useBukuDompetStore } from "@/store/useBukuDompetStore";
import { useFamilyStore } from "@/store/useFamilyStore";
import { PiggyCharacter } from "@/components/wallet/CharacterSkins";
import { MoneyPositionCard } from "@/components/wallet/MoneyPositionCard";
import { normalizeSkin } from "@/lib/skins";
import { activityOf, byActivity, type Activity } from "@/lib/finance/insights";
import type { SavingsGoal } from "@/lib/family-types";

export type FinancePart = "tindakan" | "anggaran" | "dompet" | "celengan";

function isIncomeDecision(r: unknown): r is IncomeDecisionNeeded {
  return Boolean(r) && typeof r === "object" && (r as { needsDecision?: boolean }).needsDecision === true;
}

function GrantDecisionRow({ g }: { g: GrantRequest }) {
  const approve = useFinanceStore((s) => s.approveGrantRequest);
  const reject = useFinanceStore((s) => s.rejectGrantRequest);
  const [amount, setAmount] = useState(String(g.requestedAmount));
  const [note, setNote] = useState("");
  const [open, setOpen] = useState(false);
  return (
    <li className="rounded-2xl bg-white border-2 border-[#E6DFD2] p-3 space-y-2">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-display text-sm font-extrabold text-[#3D352E] break-words">{g.title}</p>
          <p className="text-[11px] font-bold text-[#7A6E65]">{g.category} • diminta {formatRupiah(g.requestedAmount)}</p>
        </div>
        <TactileButton type="button" variant="white" size="sm" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
          {open ? "Tutup" : "Tinjau"}
        </TactileButton>
      </div>
      {open && (
        <div className="space-y-3">
          <ul className="space-y-1">
            {g.items.map((it, i) => (
              <li key={i} className="flex justify-between gap-2 text-xs font-bold text-[#3D352E]">
                <span className="truncate">{it.label}</span>
                <span className="tabular-nums shrink-0">{formatRupiah(it.amount)}</span>
              </li>
            ))}
          </ul>
          {g.note && <p className="text-xs font-bold text-[#7A6E65]">Catatan anak: {g.note}</p>}
          {g.proofPhoto && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={g.proofPhoto} alt={`Foto pendukung ${g.title}`} className="w-full max-h-56 object-contain rounded-2xl border-2 border-[#E6DFD2] bg-[#F7F3EB]" />
          )}
          <MoneyInput label="Jumlah disetujui (boleh dikurangi)" value={amount} onChange={setAmount} />
          <label className="block">
            <span className="block mb-1 text-xs font-display font-extrabold text-[#7A6E65]">Catatan / alasan</span>
            <input value={note} maxLength={160} onChange={(e) => setNote(e.target.value)} className={FIELD_CLASS} />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <TactileButton type="button" variant="matcha" size="md" onClick={() => act(approve(g.id, toInt(amount), note), "Kebutuhan darurat disetujui")}>
              Setujui
            </TactileButton>
            <TactileButton type="button" variant="peach" size="md" onClick={() => notify.result(reject(g.id, note), "Kebutuhan darurat ditolak", "Belum bisa")}>
              Tolak
            </TactileButton>
          </div>
        </div>
      )}
    </li>
  );
}

/** Notifikasi + konfeti kecil hanya bila aksi Supervisor berhasil. */
function act(res: { success: boolean; message: string }, okTitle: string, failTitle = "Belum bisa") {
  notify.result(res, okTitle, failTitle);
  if (res.success) {
    soundEffects.coinChime();
    fireCozyConfetti("normal");
  }
}

const MOOD_TEXT = { happy: "Aman", worried: "Mulai menipis", empty: "Hampir habis", sleepy: "Belum diisi" } as const;
const MOOD_TONE = { happy: "bg-[#EFFBE6] text-[#2E6F00]", worried: "bg-[#FFFBEB] text-[#8A6A00]", empty: "bg-[#FFF2F0] text-[#C83E2B]", sleepy: "bg-[#F7F3EB] text-[#7A6E65]" } as const;

/** Kartu bagian (selalu terbuka) di halaman menu. */
function SectionCard({ id, art, title, subtitle, children, tint = "white", badge }: { id?: string; art: SectionArtId; title: string; subtitle?: string; children: React.ReactNode; tint?: "white" | "sky" | "taro" | "honey"; badge?: number }) {
  return (
    <LumiSection fixed id={id} art={art} title={title} subtitle={subtitle} tone={tint} badge={badge} className="scroll-mt-24">
      {children}
    </LumiSection>
  );
}

/** Lencana aktivitas sederhana: hanya muncul bila dompet/celengan dipakai bulan ini. */
function ActivityTag({ a, hot, verb = "Dipakai" }: { a?: Activity; hot?: boolean; verb?: string }) {
  if (!a || a.count === 0) return null;
  return (
    <span className={cn("inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-extrabold", hot ? "bg-[#FFF3E0] text-[#B25E00]" : "bg-[#F7F3EB] text-[#7A6E65]")}>
      {hot && (
        <motion.span animate={{ scale: [1, 1.3, 1] }} transition={{ duration: 1.2, repeat: Infinity }}>
          <GlyphInline name="flame" className="w-3 h-3" />
        </motion.span>
      )}
      {hot ? "Paling sering" : `${verb} ${a.count}x`}
    </span>
  );
}

function ReadOnlyGoal({ g, a, idx, hot }: { g: SavingsGoal; a?: Activity; idx: number; hot: boolean }) {
  const pct = Math.min(100, Math.round((g.savedAmount / Math.max(1, g.targetAmount)) * 100));
  return (
    <motion.li layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ layout: { type: "spring", stiffness: 300, damping: 30 }, delay: Math.min(idx, 6) * 0.05 }} className={cn("rounded-2xl bg-[#FFF8FA] border-2 p-3 flex items-center gap-3", hot ? "border-[#FFB3C2]" : "border-[#FFD9E0]")}>
      <div className="w-16 shrink-0">
        <PiggyCharacter character={normalizeSkin("piggy", g.skin).character} pct={pct} className="w-full h-auto" animated={hot} />
      </div>
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex items-center justify-between gap-2">
          <p className="font-display text-sm font-extrabold text-[#3D352E] truncate">{g.name}</p>
          {pct >= 100 ? (
            <span className="shrink-0 px-1.5 py-0.5 rounded-full bg-[#EFFBE6] text-[#2E6F00] text-[10px] font-extrabold">Tercapai!</span>
          ) : (
            <span className="shrink-0 font-display text-xs font-extrabold tabular-nums text-[#C2185B]">{pct}%</span>
          )}
        </div>
        <ChunkyProgressBar value={g.savedAmount} max={Math.max(1, g.targetAmount)} variant={pct >= 100 ? "matcha" : "honey"} />
        <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold text-[#7A6E65] tabular-nums">
          <span>
            {formatRupiah(g.savedAmount)} dari {formatRupiah(g.targetAmount)}
          </span>
          <ActivityTag a={a} hot={hot} verb="Diisi" />
        </div>
      </div>
    </motion.li>
  );
}

function ReadOnlyWallet({ w, all, idx, act, hot = false }: { w: WalletView; all: WalletView[]; idx: number; act?: Activity; hot?: boolean }) {
  const ratio = w.allocated > 0 ? Math.max(0, w.balance) / w.allocated : 0;
  const mood = w.type === "savings" ? "happy" : moodOf(ratio, w.allocated);
  const lt = w.lastTransfer;
  const nameOf = (id: string) => all.find((x) => x.id === id)?.name ?? "dompet lain";
  return (
    <motion.li layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ layout: { type: "spring", stiffness: 300, damping: 30 }, delay: Math.min(idx, 6) * 0.06 }} className={cn("rounded-2xl bg-[#FFFDF9] border-2 p-3 space-y-2", hot ? "border-[#FFCF8A]" : "border-[#EFE8DA]")}>
      <div className="flex items-center gap-3">
        <div className="w-14 shrink-0">
          <WalletIllustration type={w.type} ratio={w.type === "savings" ? 1 : ratio} allocated={w.type === "savings" ? 1 : w.allocated} locked={w.type === "commitment" && Boolean(w.isLocked)} className="w-full" />
        </div>
        <div className="min-w-0 flex-1 space-y-0.5">
          <div className="flex items-center justify-between gap-2">
            <p className="font-display text-sm font-extrabold text-[#3D352E] truncate">{w.name}</p>
            {w.type !== "savings" && <span className={cn("shrink-0 px-1.5 py-0.5 rounded-full text-[10px] font-extrabold", MOOD_TONE[mood])}>{MOOD_TEXT[mood]}</span>}
          </div>
          <div className="flex items-baseline flex-wrap gap-x-1.5">
            <RollingNumber value={w.balance} prefix="Rp" isCurrency className="text-base text-[#3D352E]" />
            <span className="text-[11px] font-bold text-[#7A6E65] tabular-nums">{w.type === "savings" ? "tabungan wajib" : `sisa dari ${formatRupiah(w.allocated)}`}</span>
          </div>
          {w.type !== "savings" && <ActivityTag a={act} hot={hot} />}
        </div>
      </div>
      {w.type !== "savings" && <ChunkyProgressBar value={Math.min(w.spent, w.allocated)} max={Math.max(1, w.allocated)} variant={w.balance <= 0 ? "peach" : "sky"} />}
      {lt && (
        <p className="text-[11px] font-bold text-[#7A6E65] leading-snug rounded-xl bg-[#F6FBFF] border border-[#DCEBF5] px-2 py-1.5">
          Saldo digeser {formatRupiah(lt.amount)} {lt.toId === w.id ? `dari ${nameOf(lt.fromId)}` : `ke ${nameOf(lt.toId)}`}: “{lt.reason}”
        </p>
      )}
    </motion.li>
  );
}

export function SupervisorFinancePanel({ user, part }: { user: ProfileData; part: FinancePart }) {
  useEnsureWallets(user.id, false);
  const ctx = useFinanceContext(user.id);
  const allTxs = useBukuDompetStore((s) => s.transactions);
  const goalsAll = useFamilyStore((s) => s.goals);
  const record = useFinanceStore((s) => s.recordSupervisorIncome);
  const resolve = useFinanceStore((s) => s.resolveSupervisorIncome);
  const verify = useFinanceStore((s) => s.verifyChildIncome);
  const rejectIncome = useFinanceStore((s) => s.rejectChildIncome);
  const closingsAll = useFinanceStore((s) => s.monthlyClosings);
  const decideLoan = useFinanceStore((s) => s.decideVaultLoan);
  const { queue, grants, loans, count } = useSupervisorInbox(user.id);
  const { unread, markRead } = useUnreadNews(user.id);

  const [budgetOpen, setBudgetOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [amount, setAmount] = useState("");
  const [title, setTitle] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [pending, setPending] = useState<{ prompt: string; candidate: TransactionRecord; amount: number; title: string } | null>(null);

  const closings = closingsAll.filter((c) => c.userId === user.id).sort((a, b) => (a.cycleKey < b.cycleKey ? 1 : -1)).slice(0, 3);

  if (!ctx) return null;
  const policy = ROLLOVER_POLICIES.find((p) => p.id === ctx.budget.rolloverPolicy);
  const spendWallets = ctx.wallets.filter((w) => w.type !== "savings");
  // Dompet & celengan yang paling sering dipakai siklus ini naik ke atas.
  const usage = activityOf(allTxs as unknown as (FinTx & { goalId?: string })[], { userId: user.id, start: ctx.cycle.start, end: ctx.cycle.end });
  const walletsSorted = byActivity(ctx.wallets, usage.wallets);
  const topWallet = walletsSorted.find((w) => (usage.wallets[w.id]?.count ?? 0) > 0)?.id;
  const myGoals = byActivity(goalsAll.filter((g) => g.userId === user.id), usage.goals);
  const topGoal = myGoals.find((g) => (usage.goals[g.id]?.count ?? 0) > 0)?.id;

  const submitIncome = () => {
    const n = toInt(amount);
    const res = record({ userId: user.id, amount: n, title: title.trim() || undefined });
    if (isIncomeDecision(res)) {
      setPending({ prompt: res.prompt, candidate: res.candidate, amount: n, title: title.trim() });
      return;
    }
    if (!res.success) {
      setErr(res.message);
      return;
    }
    act(res, "Uang masuk tercatat");
    setAmount("");
    setTitle("");
    setErr(null);
  };

  const decide = (same: boolean) => {
    if (!pending) return;
    const res = resolve({ userId: user.id, amount: pending.amount, title: pending.title || undefined, candidateId: pending.candidate.id, same });
    act(res, same ? "Dikonfirmasi" : "Uang masuk tercatat");
    if (res.success) {
      setPending(null);
      setAmount("");
      setTitle("");
      setErr(null);
    }
  };

  return (
    <section aria-label={`Keuangan ${user.display_name}`} className="min-w-0">
      <MotionConfig reducedMotion="user">
        <div className="space-y-4 min-w-0">
          {/* ───────── PERLU TINDAKAN ───────── */}
          {part === "tindakan" && (
            <>
              <SectionCard
                id="perlu-tindakan"
                art="bell"
                title="Menunggu keputusan Anda"
                subtitle={count > 0 ? `${count} hal perlu disetujui atau ditolak.` : `Tidak ada yang menunggu. ${user.display_name} bisa lanjut dengan tenang.`}
                tint={count > 0 ? "honey" : "white"}
                badge={count}
              >
                {count === 0 && (
                  <div className="flex items-center gap-3">
                    <AllClearCheck />
                    <p className="text-xs font-bold text-[#7A6E65] leading-relaxed">Semua beres. Uang masuk yang dicatat anak, pengajuan kebutuhan darurat, dan pinjaman celengan akan muncul di sini.</p>
                  </div>
                )}
                <AnimatePresence initial={false}>
                  {queue.length > 0 && (
                    <motion.div key="queue" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="space-y-2 overflow-hidden">
                      <p className="text-xs font-display font-extrabold text-[#8A6A00]">Uang masuk yang dicatat anak ({queue.length})</p>
                      <ul className="space-y-2">
                        {queue.map((t) => (
                          <li key={t.id} className="rounded-2xl bg-white border-2 border-[#FDE08D] p-2.5 space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <p className="truncate font-display text-xs font-extrabold text-[#3D352E]">{t.title}</p>
                              <span className="font-display text-xs font-extrabold tabular-nums text-[#3D352E]">{formatRupiah(Number(t.total_amount))}</span>
                            </div>
                            <p className="text-[11px] font-bold text-[#7A6E65]">{shortDateLabel(t.transaction_date)} • apakah benar diterima?</p>
                            <div className="flex gap-2">
                              <TactileButton type="button" variant="matcha" size="sm" onClick={() => act(verify(t.id), "Terverifikasi")}>
                                Benar
                              </TactileButton>
                              <TactileButton type="button" variant="peach" size="sm" onClick={() => notify.result(rejectIncome(t.id), "Ditolak", "Belum bisa")}>
                                Tolak
                              </TactileButton>
                            </div>
                          </li>
                        ))}
                      </ul>
                    </motion.div>
                  )}
                  {grants.length > 0 && (
                    <motion.div key="grants" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="space-y-2 overflow-hidden">
                      <p className="text-xs font-display font-extrabold text-[#8A3FC2]">Pengajuan kebutuhan darurat ({grants.length})</p>
                      <ul className="space-y-2">
                        {grants.map((g) => (
                          <GrantDecisionRow key={g.id} g={g} />
                        ))}
                      </ul>
                    </motion.div>
                  )}
                  {loans.length > 0 && (
                    <motion.div key="loans" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="space-y-2 overflow-hidden">
                      <p className="text-xs font-display font-extrabold text-[#1E88E5]">Pinjam dari celengan ({loans.length})</p>
                      <ul className="space-y-2">
                        {loans.map((l) => (
                          <li key={l.id} className="rounded-2xl bg-white border-2 border-[#BCE3FF] p-2.5 space-y-2">
                            <p className="font-display text-xs font-extrabold text-[#3D352E]">
                              {formatRupiah(l.amount)} — {l.reason}
                            </p>
                            <p className="text-[11px] font-bold text-[#7A6E65]">Nanti dikembalikan anak ke celengan.</p>
                            <div className="flex gap-2">
                              <TactileButton type="button" variant="matcha" size="sm" onClick={() => act(decideLoan(l.id, true), "Pinjaman disetujui")}>
                                Setujui
                              </TactileButton>
                              <TactileButton type="button" variant="peach" size="sm" onClick={() => notify.result(decideLoan(l.id, false), "Pinjaman ditolak", "Belum bisa")}>
                                Tolak
                              </TactileButton>
                            </div>
                          </li>
                        ))}
                      </ul>
                    </motion.div>
                  )}
                </AnimatePresence>
              </SectionCard>

              {unread.length > 0 && (
                <SectionCard art="coins" title="Kabar baru" subtitle="Hanya pemberitahuan. Tandai sudah dibaca agar hilang dari daftar." badge={unread.length}>
                  <ul className="space-y-2">
                    <AnimatePresence initial={false}>
                      {unread.map((n) => (
                        <motion.li key={n.key} layout initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 40, height: 0, marginTop: 0 }} className="flex items-center gap-3 rounded-2xl bg-[#F6FBFF] border-2 border-[#DCEBF5] p-2.5 overflow-hidden">
                          <div className="w-11 shrink-0">
                            <WalletIllustration ratio={0.9} open className="w-full" label="Dompet baru" />
                          </div>
                          <p className="flex-1 min-w-0 text-xs font-bold text-[#3D352E] leading-relaxed">
                            {user.display_name} membuka <strong>{n.count} dompet baru</strong> pada {shortDateLabel(n.at.slice(0, 10))}.
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              soundEffects.tactileClick();
                              markRead([n.key]);
                            }}
                            className="shrink-0 px-2.5 py-1.5 rounded-xl bg-white border-2 border-[#DCEBF5] border-b-[3px] text-[11px] font-display font-extrabold text-[#1E88E5] cursor-pointer inline-flex items-center gap-1"
                          >
                            <GlyphInline name="check" className="w-3.5 h-3.5" /> Sudah dibaca
                          </button>
                        </motion.li>
                      ))}
                    </AnimatePresence>
                  </ul>
                  {unread.length > 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        soundEffects.tactileClick();
                        markRead(unread.map((n) => n.key));
                      }}
                      className="text-xs font-display font-extrabold text-[#1E88E5] underline cursor-pointer"
                    >
                      Tandai semua sudah dibaca
                    </button>
                  )}
                </SectionCard>
              )}
            </>
          )}

          {/* ───────── ANGGARAN ───────── */}
          {part === "anggaran" && (
            <>
              <SectionCard id="atur-anggaran" art="target" title="Uang bulanan" subtitle={`Jatah ${user.display_name} sebulan dan pembagiannya.`}>
                <BudgetExplainer monthlyCash={ctx.monthlyCash} mandatory={ctx.budget.mandatorySavingsTarget} allocated={ctx.allocated} unallocated={Math.max(0, ctx.unallocated)} />
                <SpendMeter spent={ctx.totals.ownSpent} budget={ctx.budget.monthlyBudget} />
                <CycleDays totalDays={ctx.cycle.totalDays} daysLeft={ctx.cycle.daysLeft} label={`Bulan ini dimulai tanggal ${ctx.budget.cycleStartDay}`} />
                <p className="flex items-start gap-2 rounded-2xl bg-[#F7F3EB] border-2 border-[#E6DFD2] p-2.5 text-[11px] font-bold text-[#7A6E65] leading-relaxed">
                  <GlyphInline name="swap" className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    Sisa uang di akhir bulan: <strong className="text-[#3D352E]">{policy?.label ?? "-"}</strong>.
                    {ctx.carriedOver > 0 ? ` Sisa bulan lalu yang dibawa: ${formatRupiah(ctx.carriedOver)}.` : ""}
                    {ctx.budget.hasPendingChange ? " Perubahan anggaran berlaku mulai bulan berikutnya." : ""}
                  </span>
                </p>
                <TactileButton type="button" variant="matcha" size="md" fullWidth onClick={() => setBudgetOpen(true)}>
                  <GlyphInline name="pencil" /> Ubah Anggaran
                </TactileButton>
              </SectionCard>

              <SectionCard id="posisi-uang" art="coins" title="Uang diterima & saldo rekening" subtitle={`Berapa yang sudah sampai ke ${user.display_name}, dan apakah catatannya cocok dengan saldo nyata.`}>
                <MoneyPositionCard userId={user.id} readOnly name={user.display_name} />
              </SectionCard>

              <SectionCard id="uang-masuk" art="income" title="Catat uang masuk" subtitle="Uang saku yang Anda kirim. Bila anak sudah mencatat yang sama, Anda ditanya agar tidak tercatat dua kali.">
                <div className="space-y-3">
                  <MoneyInput label="Jumlah" value={amount} onChange={setAmount} />
                  <label className="block">
                    <span className="block mb-1 text-xs font-display font-extrabold text-[#7A6E65]">Keterangan (opsional)</span>
                    <input value={title} maxLength={60} onChange={(e) => setTitle(e.target.value)} placeholder="Uang saku dari orang tua" className={FIELD_CLASS} />
                  </label>
                  {err && (
                    <p role="alert" className="text-xs font-bold text-[#C83E2B]">
                      {err}
                    </p>
                  )}
                  <TactileButton type="button" variant="matcha" size="md" fullWidth disabled={toInt(amount) <= 0} onClick={submitIncome}>
                    Catat Uang Masuk
                  </TactileButton>
                </div>
              </SectionCard>

              {closings.length > 0 && (
                <SectionCard art="book" title="Riwayat tutup buku" subtitle="Ke mana sisa uang bulan-bulan sebelumnya.">
                  <ul className="space-y-1.5">
                    {closings.map((c) => (
                      <li key={c.id} className="flex items-center justify-between gap-2 rounded-xl bg-[#FFFDF9] border-2 border-[#EFE8DA] px-2.5 py-2 text-xs font-bold text-[#3D352E]">
                        <span className="font-display font-extrabold">{c.cycleKey}</span>
                        <span className="text-right tabular-nums">
                          ditabung {formatRupiah(c.savedToVaultAmount)} • dibawa {formatRupiah(c.rolledOverAmount)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </SectionCard>
              )}
            </>
          )}

          {/* ───────── DOMPET ───────── */}
          {part === "dompet" && (
            <SectionCard
              id="dompet-anak"
              art="wallet"
              title={`Dompet ${user.display_name}`}
              subtitle={spendWallets.length > 0 ? `${spendWallets.length} dompet • sisa ${formatRupiah(spendWallets.reduce((s, w) => s + Math.max(0, w.balance), 0))}. Yang paling sering dipakai ada di atas.` : undefined}
            >
              {spendWallets.length === 0 ? (
                <div className="flex items-center gap-3 rounded-2xl bg-[#FFFDF9] border-2 border-[#EFE8DA] p-3">
                  <div className="w-20 shrink-0">
                    <WalletIllustration ratio={0} allocated={0} className="w-full" label="Belum ada dompet" />
                  </div>
                  <p className="text-xs font-bold text-[#7A6E65] leading-relaxed">{user.display_name} belum membuka dompet. Setelah anggaran diatur, anak membagi uangnya ke beberapa dompet.</p>
                </div>
              ) : (
                <ul className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {walletsSorted.map((w, i) => (
                    <ReadOnlyWallet key={w.id} w={w} all={ctx.wallets} idx={i} act={usage.wallets[w.id]} hot={w.id === topWallet} />
                  ))}
                </ul>
              )}
              {ctx.grantWallets.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-display font-extrabold text-[#8A3FC2]">Dana kebutuhan darurat (di luar uang bulanan)</p>
                  <ul className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {ctx.grantWallets.map((w, i) => (
                      <ReadOnlyWallet key={w.id} w={w} all={ctx.wallets} idx={i} />
                    ))}
                  </ul>
                </div>
              )}
              <button type="button" onClick={() => setGuideOpen((v) => !v)} aria-expanded={guideOpen} className="w-full text-left text-xs font-display font-extrabold text-[#8A3FC2] cursor-pointer">
                {guideOpen ? "Sembunyikan cara kerja" : "Bagaimana dompet bekerja?"}
              </button>
              <AnimatePresence initial={false}>
                {guideOpen && (
                  <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                    <HowItWorks />
                  </motion.div>
                )}
              </AnimatePresence>
            </SectionCard>
          )}

          {/* ───────── CELENGAN ───────── */}
          {part === "celengan" && (
            <SectionCard
              id="celengan-anak"
              art="piggy"
              title={`Celengan impian ${user.display_name}`}
              subtitle={myGoals.length > 0 ? `${myGoals.length} celengan • terkumpul ${formatRupiah(myGoals.reduce((s, g) => s + g.savedAmount, 0))}. Yang paling sering diisi ada di atas.` : undefined}
            >
              {myGoals.length === 0 ? (
                <div className="flex items-center gap-3 rounded-2xl bg-[#FFF8FA] border-2 border-[#FFD9E0] p-3">
                  <div className="w-16 shrink-0">
                    <PiggyCharacter character={normalizeSkin("piggy", undefined).character} pct={0} className="w-full h-auto" />
                  </div>
                  <p className="text-xs font-bold text-[#7A6E65] leading-relaxed">{user.display_name} belum membuat celengan impian.</p>
                </div>
              ) : (
                <ul className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {myGoals.map((g, i) => (
                    <ReadOnlyGoal key={g.id} g={g} a={usage.goals[g.id]} idx={i} hot={g.id === topGoal} />
                  ))}
                </ul>
              )}
            </SectionCard>
          )}
        </div>
      </MotionConfig>

      <CozySheet
        open={Boolean(pending)}
        onOpenChange={(o) => !o && setPending(null)}
        title="Apakah ini kiriman yang sama?"
        description={pending?.prompt ?? ""}
        icon={<GlyphInline name="swap" className="w-7 h-7" />}
        footer={
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <TactileButton type="button" variant="matcha" size="lg" onClick={() => decide(true)}>
              Ya, sama
            </TactileButton>
            <TactileButton type="button" variant="white" size="lg" onClick={() => decide(false)}>
              Bukan, catat baru
            </TactileButton>
          </div>
        }
      >
        {pending && (
          <p className="text-sm font-bold text-[#3D352E] leading-relaxed">
            Anda mencatat {formatRupiah(pending.amount)}. Bila sama, catatan anak ditandai benar dan saldo tidak bertambah dua kali.
          </p>
        )}
      </CozySheet>

      <BudgetConfigSheet userId={user.id} name={user.display_name} open={budgetOpen} onOpenChange={setBudgetOpen} />
    </section>
  );
}

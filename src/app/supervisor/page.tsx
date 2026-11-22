"use client";

import React, { Suspense, useState, useMemo, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useBukuDompetStore, isChildRole } from "@/store/useBukuDompetStore";
import { SupervisorShell } from "@/components/supervisor/SupervisorShell";
import { KidStoryPanel } from "@/components/supervisor/KidStoryPanel";
import { KidArcadePanel } from "@/components/supervisor/KidArcadePanel";
import { arcadeInsights, storyInsights } from "@/lib/kid-insights";
import { ARCADE_CATEGORIES } from "@/lib/arcade-modes";
import { EMOTION_LABEL } from "@/components/illustrations/DetectiveAndStoryAssets";
import { SupervisorFinancePanel } from "@/components/supervisor/SupervisorFinancePanel";
import { ChildSummaryCard } from "@/components/supervisor/ChildSummaryCard";
import { TopCategoriesCard } from "@/components/supervisor/TopCategoriesCard";
import { SupervisorJournal } from "@/components/supervisor/SupervisorJournal";
import { LumiSection } from "@/components/ui/LumiSection";
import { TutorialButton, TutorialTour, useTutorial, type TourStep } from "@/components/tutorial/TutorialTour";
import { SupMenuHeading, SupMenuStrip, SupMenuTile, isSupMenuId, supMenu, supMenusFor, useUnreadNews, type SupMenuId } from "@/components/supervisor/SupervisorMenu";
import { useSupervisorInbox } from "@/lib/use-supervisor-inbox";
import { useFinanceContext } from "@/lib/use-finance";
import { useFamilyStore } from "@/store/useFamilyStore";
import { localDateStr } from "@/lib/dates";
import {
  analyzeSpendingDetective,
  getLevelFromXp,
} from "@/lib/spending-detective";
import { CozyIcon } from "@/components/illustrations/CozyIcons";
import {
  CozyCard,
  RollingNumber,
  formatRupiah,
} from "@/components/ui/CozyPrimitives";
import { CozyConfirmModal } from "@/components/ui/CozyConfirmModal";
import { soundEffects, fireCozyConfetti } from "@/lib/sound-effects";
import { formatCompactRupiah } from "@/lib/utils";


/** Tanggal lokal (WIB tidak lagi bergeser seperti saat memakai UTC). */
function getRelativeDateStr(daysOffset: number): string {
  return localDateStr(daysOffset);
}

/** V6.1: Pemantauan = Portal (ringkasan anak + kartu menu) dan halaman per menu (`?menu=`). */
export default function SupervisorDashboardPage() {
  return (
    <Suspense fallback={null}>
      <SupervisorMonitor />
    </Suspense>
  );
}

function SupervisorMonitor() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    activeProfileId,
    monitoredUserId,
    profiles,
    supervisorAssignments,
    transactions,
    streakFreezeDates,
    zeroSpendDates,
    setMonitoredUserId,
    sendSupervisorCheer,
  } = useBukuDompetStore();

  // Active Supervisor Profile
  const supervisorProfiles = useMemo(
    () => profiles.filter((p) => p.role === "supervisor"),
    [profiles]
  );

  const activeSupervisor =
    supervisorProfiles.find((p) => p.id === activeProfileId) ||
    supervisorProfiles[0] ||
    profiles[0];

  // Strict RBAC Filter: Only users assigned to this Supervisor by Admin
  const assignedUsers = useMemo(() => {
    const allowedUserIds = new Set(
      supervisorAssignments
        .filter((a) => a.supervisorId === activeSupervisor.id)
        .map((a) => a.userId)
    );
    return profiles.filter(
      (p) => isChildRole(p.role) && p.isActive !== false && allowedUserIds.has(p.id)
    );
  }, [profiles, supervisorAssignments, activeSupervisor.id]);

  const inspectedUser =
    assignedUsers.find((u) => u.id === monitoredUserId) ||
    assignedUsers[0] ||
    profiles.find((p) => isChildRole(p.role)) ||
    profiles[0];

  const isKid = inspectedUser.role === "schoolchild";
  const rawMenu = searchParams.get("menu");
  const menu: SupMenuId | null = isSupMenuId(rawMenu, isKid) ? rawMenu : null;
  const menus = supMenusFor(isKid);
  const goMenu = (id: SupMenuId | null) => {
    if (id === menu) return;
    router.push(id ? `/supervisor?menu=${id}` : "/supervisor", { scroll: false });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Ringkasan satu baris untuk tiap kartu menu.
  const inbox = useSupervisorInbox(inspectedUser.id);
  const { unread } = useUnreadNews(inspectedUser.id);
  const finCtx = useFinanceContext(inspectedUser.id);
  const goalsAll = useFamilyStore((s) => s.goals);
  const goalCount = goalsAll.filter((g) => g.userId === inspectedUser.id).length;
  const kidGoals = goalsAll.filter((g) => g.userId === inspectedUser.id);
  const storiesAll = useFamilyStore((s) => s.stories);
  const playsAll = useFamilyStore((s) => s.arcadePlays);
  const kidStory = useMemo(() => (isKid ? storyInsights(storiesAll, inspectedUser.id, localDateStr()) : null), [isKid, storiesAll, inspectedUser.id]);
  const kidArcade = useMemo(() => (isKid ? arcadeInsights(playsAll, inspectedUser.id, localDateStr(), ARCADE_CATEGORIES.map((c) => c.id)) : null), [isKid, playsAll, inspectedUser.id]);
  const tour = useTutorial(`supervisor-${activeSupervisor.id}`, true, 900);

  const userTransactions = useMemo(
    () => transactions.filter((t) => t.user_id === inspectedUser.id),
    [transactions, inspectedUser.id]
  );

  const [cheerMessage, setCheerMessage] = useState<string | null>(null);
  const [customCheerNote, setCustomCheerNote] = useState<string>(
    `Bangga banget lihat catatan kas ${inspectedUser.display_name} rapi & jujur!`
  );
  const [confirmCheerOpen, setConfirmCheerOpen] = useState<boolean>(false);

  const todayStr = getRelativeDateStr(0);

  // Versi 5.1: setelah login, Supervisor wajib memilih anak dulu (halaman "Pilih Anak").
  const supervisorChildChosen = useBukuDompetStore((s) => s.supervisorChildChosen);
  useEffect(() => {
    if (!supervisorChildChosen) router.replace("/supervisor/pilih");
  }, [supervisorChildChosen, router]);

  const levelInfo = getLevelFromXp(inspectedUser.xp);
  const currentStage = inspectedUser.currentStage || 1;
  const petName = inspectedUser.petCustomName || "Mochi";

  const report = analyzeSpendingDetective({
    transactions: userTransactions,
    monthlyBudgetTarget: inspectedUser.monthly_budget_target,
    monthlySavingTarget: inspectedUser.monthly_saving_target,
    userLevel: levelInfo.level,
    currentStage,
    petCustomName: petName,
  });

  // Dihitung dari stiker yang tersimpan di profil anak (ikut tersinkron), bukan variabel lokal perangkat.
  const myCheers = (inspectedUser.supervisorCheers ?? []).filter(
    (c) => c.fromSupervisorName === activeSupervisor?.display_name
  );
  const alreadyCheeredToday = myCheers.some((c) => c.sentAt === todayStr);
  const supervisorCheersCount = myCheers.length;

  const executeSendCheer = () => {
    const res = sendSupervisorCheer(customCheerNote);
    setCheerMessage(res.message);
    if (res.success) {
      soundEffects.comboFanfare();
      fireCozyConfetti("combo");
    } else {
      soundEffects.tactileClick();
    }
  };

  const weeklyIncomeTotal = useMemo(() => {
    const sevenDaysAgo = getRelativeDateStr(-6);
    return userTransactions
      .filter(
        (t) =>
          t.transaction_date >= sevenDaysAgo &&
          t.transaction_date <= todayStr &&
          t.type === "income"
      )
      .reduce((s, t) => s + Number(t.total_amount), 0);
  }, [userTransactions, todayStr]);


  const spendWallets = finCtx ? finCtx.wallets.filter((w) => w.type !== "savings") : [];
  const usedPct = finCtx && finCtx.budget.monthlyBudget > 0 ? Math.round((finCtx.totals.ownSpent / finCtx.budget.monthlyBudget) * 100) : 0;
  const todayCount = userTransactions.filter((t) => t.transaction_date === todayStr).length;
  const tileInfo: Record<SupMenuId, { summary?: string; tone?: "neutral" | "good" | "warn" | "bad"; badge?: number }> = {
    tindakan:
      inbox.count > 0
        ? { summary: `${inbox.count} menunggu keputusan`, tone: "warn", badge: inbox.count }
        : unread.length > 0
          ? { summary: `${unread.length} kabar baru`, tone: "neutral", badge: unread.length }
          : { summary: "Semua beres", tone: "good" },
    pengeluaran: { summary: `Hari ini ${formatRupiah(report.todayTotalSpend)}`, tone: report.dssl > 0 && report.todayTotalSpend > report.dssl ? "bad" : "neutral" },
    anggaran:
      finCtx && finCtx.budget.monthlyBudget > 0
        ? { summary: `${formatRupiah(finCtx.budget.monthlyBudget)}/bln • terpakai ${usedPct}%`, tone: usedPct > 100 ? "bad" : usedPct > 80 ? "warn" : "neutral" }
        : { summary: "Belum diatur", tone: "warn" },
    dompet:
      spendWallets.length > 0
        ? { summary: `${spendWallets.length} dompet • sisa ${formatRupiah(spendWallets.reduce((s, w) => s + Math.max(0, w.balance), 0))}`, tone: spendWallets.some((w) => w.allocated > 0 && w.balance <= 0) ? "warn" : "neutral" }
        : { summary: "Belum ada dompet" },
    celengan:
      isKid && goalCount > 0
        ? { summary: `${goalCount} impian • terkumpul ${formatRupiah(kidGoals.reduce((s, g) => s + g.savedAmount, 0))}` }
        : { summary: goalCount > 0 ? `${goalCount} celengan impian` : "Belum ada celengan" },
    jurnal: { summary: `${todayCount} catatan hari ini` },
    cerita: kidStory
      ? kidStory.needsTalk
        ? { summary: "Ada cerita sedih/cemas, yuk ajak ngobrol", tone: "warn" }
        : { summary: `Menulis ${kidStory.daysWrittenWeek}/7 hari${kidStory.topEmotionWeek ? ` • ${EMOTION_LABEL[kidStory.topEmotionWeek].toLowerCase()}` : ""}`, tone: kidStory.daysWrittenWeek >= 4 ? "good" : "neutral" }
      : {},
    arcade: kidArcade
      ? { summary: kidArcade.roundsWeek > 0 ? `${kidArcade.roundsWeek} ronde minggu ini • lulus ${kidArcade.rateWeek}%` : "Belum main minggu ini" }
      : {},
  };
  const badges: Partial<Record<SupMenuId, number>> = { tindakan: tileInfo.tindakan.badge };

  const toPortal = () => {
    if (menu) goMenu(null);
  };
  const childName = inspectedUser.display_name;
  const tourSteps: TourStep[] = [
    { title: "Selamat datang di Pemantauan", text: `Aku Kak Lumi. Kutunjukkan cara memantau ${childName} dalam satu menit.`, mood: "yay" },
    ...(isKid
      ? ([
          { target: '[data-tour="sup-child"]', before: toPortal, title: "1. Kesimpulan cepat", text: `Kondisi ${childName} dalam satu kartu: hari menulis cerita, perasaan minggu ini, waktu main games, dan tombol kirim semangat.`, mood: "wow" },
          { target: '[data-tour="sup-menu"]', before: toPortal, title: "2. Tiga menu", text: `Anak SD tidak mencatat kas, jadi menunya khusus: cerita, games belajar, dan celengan impian.`, mood: "think" },
          { target: '[data-tour="sup-menu-cerita"]', before: toPortal, title: "Cerita Harian", text: `Baca cerita ${childName}, lihat perasaannya, dan dapatkan bahan obrolan. Bila ada cerita sedih atau cemas berulang, kartunya berwarna kuning.`, mood: "ask" },
          { target: '[data-tour="sup-menu-arcade"]', before: toPortal, title: "Games Belajar", text: "Lihat kemampuan yang sedang dilatih dan atur batas waktu main harian.", mood: "wow" },
          { target: '[data-tour="sup-menu-celengan"]', before: toPortal, title: "Celengan Impian", text: `Pantau tabungan ${childName} untuk barang impiannya.`, mood: "idle" },
        ] as TourStep[])
      : ([
          { target: '[data-tour="sup-child"]', before: toPortal, title: "1. Kesimpulan cepat", text: `Kondisi ${childName} dalam satu kartu: streak, sisa uang bulan ini, batas aman per hari, dan tombol kirim semangat.`, mood: "wow" },
          { target: '[data-tour="sup-menu"]', before: toPortal, title: "2. Menu pemantauan", text: "Setiap kartu membuka satu halaman dengan satu topik, jadi layar tidak penuh. Angka merah artinya ada yang menunggu.", mood: "think" },
          { target: '[data-tour="sup-menu-tindakan"]', before: toPortal, title: "3. Perlu Tindakan", text: "Setujui uang masuk, kebutuhan darurat, dan pinjaman celengan di sini. Kabar seperti dompet baru bisa ditandai sudah dibaca.", mood: "ask" },
          { target: '[data-tour="sup-menu-pengeluaran"]', before: toPortal, title: "4. Pengeluaran", text: "Ke mana uang paling banyak pergi. Ketuk kategori untuk melihat barang-barangnya dan batas wajarnya.", mood: "think" },
          { target: '[data-tour="sup-menu-anggaran"]', before: toPortal, title: "Anggaran", text: "Atur uang per bulan atau per minggu, lalu catat uang saku yang Anda kirim.", mood: "idle" },
          { target: '[data-tour="sup-menu-dompet"]', before: toPortal, title: "Dompet & Celengan", text: "Dompet dan celengan punya menu sendiri. Yang paling sering dipakai otomatis naik ke atas.", mood: "wow" },
        ] as TourStep[])),
    { title: "Siap memantau!", text: "Tekan Paham agar tutorial tidak muncul lagi. Putar ulang kapan saja dari tombol Tutorial.", mood: "yay" },
  ];
  const replayTour = () => {
    toPortal();
    tour.replay();
  };

  if (!supervisorChildChosen) return null;

  return (
    <SupervisorShell
      active="monitor"
      subNav={{
        items: menus.map((m) => ({ id: m.id, label: m.label, art: m.art, badge: badges[m.id] })),
        active: menu,
        onSelect: (id) => goMenu(id as SupMenuId | null),
      }}
    >
      <TutorialTour open={tour.open} steps={tourSteps} title="Tutorial Supervisor" finishLabel="Paham" onExit={tour.exit} onFinish={tour.finish} />
      <CozyConfirmModal
        open={confirmCheerOpen}
        onClose={() => setConfirmCheerOpen(false)}
        onConfirm={executeSendCheer}
        title="Kirim Stiker Apresiasi Visual (0 Poin)?"
        description={`${activeSupervisor.display_name} akan mengirimkan Stiker Apresiasi Visual murni (0 Poin) yang langsung dipajang di kamar beranda ${inspectedUser.display_name} sebagai dukungan hangat tanpa merusak keseimbangan ekonomi poin!`}
        confirmLabel="Ya, Kirim Stiker Apresiasi!"
        confirmVariant="honey"
        mochiMood="proud_combo"
        mochiStage={report.mochiStage}
        badgeText="Apresiasi Visual Murni (0 Poin)"
      />

        {menu === null ? (
          /* ───────── PORTAL: ringkasan anak + kartu menu ───────── */
          <section className="space-y-5 min-w-0 max-w-full">
            <div data-tour="sup-child">
              <ChildSummaryCard
                user={inspectedUser}
                assignedUsers={assignedUsers}
                isKid={isKid}
                report={report}
                petName={petName}
                stage={currentStage}
                level={levelInfo.level}
                onPick={setMonitoredUserId}
                onSwap={() => {
                  soundEffects.tactileClick();
                  router.push("/supervisor/pilih");
                }}
                cheer={{ note: customCheerNote, setNote: setCustomCheerNote, already: alreadyCheeredToday, count: supervisorCheersCount, message: cheerMessage, onSend: () => setConfirmCheerOpen(true) }}
              />
            </div>
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="font-display text-lg font-extrabold text-[#3D352E] leading-tight">Menu pemantauan</h2>
                  <p className="text-xs font-bold text-[#7A6E65]">Pilih satu menu untuk melihat rinciannya.</p>
                </div>
                <TutorialButton onClick={replayTour} className="shrink-0" />
              </div>
              <div data-tour="sup-menu" className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {menus.map((m) => (
                  <SupMenuTile key={m.id} menu={m} summary={tileInfo[m.id].summary} summaryTone={tileInfo[m.id].tone} badge={tileInfo[m.id].badge} onOpen={() => goMenu(m.id)} />
                ))}
              </div>
            </div>
          </section>
        ) : (
          /* ───────── HALAMAN MENU ───────── */
          <section className="space-y-4 min-w-0 max-w-full">
            <SupMenuStrip menus={menus} active={menu} badges={badges} onSelect={goMenu} onPortal={() => goMenu(null)} />
            <SupMenuHeading menu={supMenu(menu, isKid)} childName={inspectedUser.display_name} />

            {menu === "cerita" && <KidStoryPanel user={inspectedUser} />}
            {menu === "arcade" && <KidArcadePanel user={inspectedUser} />}

            {(menu === "tindakan" || menu === "anggaran" || menu === "dompet" || menu === "celengan") && <SupervisorFinancePanel key={menu} user={inspectedUser} part={menu} />}

            {menu === "pengeluaran" && (
              <div className="space-y-4">
                <TopCategoriesCard userId={inspectedUser.id} name={inspectedUser.display_name} />
                <LumiSection fixed title="Angka hari ini, minggu, dan bulan" subtitle="Pengeluaran dibanding batas aman." art="chart" tone="sky">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 min-w-0">
            {/* Card 1: Pengeluaran Hari Ini */}
            <CozyCard tone="white" className="p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-display font-extrabold text-[#7A6E65]">
                  Pengeluaran hari ini
                </span>
                <CozyIcon name="cat_food" size={24} />
              </div>
              <div className="font-display text-xl sm:text-2xl font-extrabold text-[#C83E2B] tabular-nums break-words">
                <RollingNumber value={report.todayTotalSpend} prefix="-Rp" />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-1 text-xs font-bold text-[#7A6E65] pt-1 border-t border-[#E6DFD2]">
                <span>Batas Aman Harian:</span>
                <span className="font-display font-extrabold tabular-nums text-[#2E6F00]">
                  {formatRupiah(report.dssl)}
                </span>
              </div>
            </CozyCard>

            {/* Card 2: Pengeluaran Minggu Ini */}
            <CozyCard tone="white" className="p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-display font-extrabold text-[#7A6E65]">
                  Pengeluaran 7 hari
                </span>
                <CozyIcon name="calendar_streak" size={24} />
              </div>
              <div className="font-display text-xl sm:text-2xl font-extrabold text-[#C83E2B] tabular-nums break-words">
                <RollingNumber value={report.totalSpentThisWeek} prefix="-Rp" />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-1 text-xs font-bold text-[#7A6E65] pt-1 border-t border-[#E6DFD2]">
                <span>
                  Masuk 7 Hari: +{formatCompactRupiah(weeklyIncomeTotal)}
                </span>
                <span className="font-display font-extrabold tabular-nums text-[#3D352E]">
                  Sisa: {formatCompactRupiah(report.remainingWeeklyBudget)}
                </span>
              </div>
            </CozyCard>

            {/* Card 3: Rekap Bulan Ini */}
            <CozyCard tone="white" className="p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-display font-extrabold text-[#7A6E65]">
                  Sisa uang bulan ini
                </span>
                <CozyIcon name="cat_saving" size={24} />
              </div>
              <div className="font-display text-xl sm:text-2xl font-extrabold text-[#2E6F00] tabular-nums break-words">
                <RollingNumber
                  value={report.remainingTotalBalanceThisMonth}
                  prefix="Rp"
                />
              </div>
              <div className="flex flex-wrap items-center justify-between text-xs font-bold text-[#7A6E65] pt-1 border-t border-[#E6DFD2] gap-2">
                <span className="text-[#2E6F00]">
                  +{formatCompactRupiah(report.monthlyAllowance)}
                </span>
                <span className="text-[#C83E2B]">
                  -{formatCompactRupiah(report.totalSpentThisMonth)}
                </span>
              </div>
            </CozyCard>
          </div>
                </LumiSection>
              </div>
            )}
          </section>
        )}

        {!isKid && menu === "jurnal" && (
          <LumiSection fixed id="jurnal-kalender" title="Catatan per hari" subtitle="Satu baris per catatan. Ketuk yang bertanda barang untuk melihat rinciannya." art="calendar">
            <SupervisorJournal
              transactions={userTransactions}
              dssl={report.dssl}
              weeklyLimit={report.weeklyBudgetAllowance}
              monthlyBudget={finCtx?.budget.monthlyBudget ?? inspectedUser.monthly_budget_target}
              freezeDates={streakFreezeDates}
              zeroSpendDates={zeroSpendDates}
            />
          </LumiSection>
        )}
      </SupervisorShell>
  );
}

"use client";

import React, { Suspense, useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Volume2, VolumeX, Snowflake } from "@/components/illustrations/UiGlyphs";
import { useBukuDompetStore, isChildRole } from "@/store/useBukuDompetStore";
import { useFamilyStore } from "@/store/useFamilyStore";
import { analyzeSpendingDetective, getLevelFromXp } from "@/lib/spending-detective";
import { GROWTH_STAGE_META, getSpeciesInfo } from "@/components/illustrations/PetAvatarSystem";
import { BukuDompetLogo } from "@/components/illustrations/BukuDompetLogo";
import { CozyIcon } from "@/components/illustrations/CozyIcons";
import { RollingNumber, FloatingRewardBanner } from "@/components/ui/CozyPrimitives";
import { useSafeLogout } from "@/components/ui/SafeLogout";
import { CozyConfirmModal } from "@/components/ui/CozyConfirmModal";
import { PageTransitionLoader } from "@/components/ui/PageTransitionLoader";
import { GamificationFX } from "@/components/ui/GamificationFX";
import { TransactionDrawer } from "@/components/user/TransactionDrawer";
import { PointCashoutModal } from "@/components/user/PointCashoutModal";
import { StreakCalendarModal } from "@/components/user/StreakCalendarModal";
import { AccessoryDropModal } from "@/components/user/AccessoryDropModal";
import { SavingsVaultModal } from "@/components/user/SavingsVaultModal";
import { FinanceNotifier } from "@/components/user/FinanceNotifier";
import { SectionBackBar, SectionBottomNav, SectionSidebar } from "@/components/user/SectionNav";
import { StoryTimeModal } from "@/components/schoolchild/StoryTimeModal";
import { sectionOfPath } from "@/lib/nav-sections";
import { soundEffects } from "@/lib/sound-effects";
import { useCozyBgm } from "@/lib/cozy-bgm";
import { cn } from "@/lib/utils";

/**
 * V5.7: cangkang aplikasi dirombak.
 * - /app adalah PORTAL (kartu besar ke Kas, Chat, Postingan, Pet, Misi) tanpa sidebar.
 * - Di dalam tiap ruang, sidebar/bilah bawah hanya berisi halaman ruang itu (lihat `SectionNav`).
 * - Panel pendamping kanan (pet, inspektur, dompet poin) dihapus agar layar tidak padat; isinya pindah ke
 *   halaman yang relevan (Pet, Jurnal Kas, Misi) dan ke ringkasan di Portal. HUD atas tetap menampilkan streak & poin.
 * Rute lama (/app/missions, /app/rewards, /app/detective, /app/shop, /app/journey) tetap berfungsi lewat pengalihan.
 */
export function UserAppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { isPlaying: isBgmPlaying, toggleBgm } = useCozyBgm();

  const {
    currentRole,
    activeProfileId,
    monitoredUserId,
    profiles,
    transactions,
    isProudComboActive,
    particleBurstKey,
    setTransactionDrawerOpen,
    setCashoutModalOpen,
    setStreakCalendarOpen,
    setStoryModalOpen,
    setSavingsModalOpen,
    triggerActionLoading,
  } = useBukuDompetStore();
  const safeLogout = useSafeLogout();
  const markRemindersSeen = useFamilyStore((s) => s.markRemindersSeen);

  const [confirmExitOpen, setConfirmExitOpen] = useState<boolean>(false);
  const [hudPulse, setHudPulse] = useState<boolean>(false);

  useEffect(() => {
    if (particleBurstKey <= 0) return;
    const t1 = setTimeout(() => setHudPulse(true), 520);
    const t2 = setTimeout(() => setHudPulse(false), 1050);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [particleBurstKey]);

  const userProfile =
    (isChildRole(currentRole)
      ? profiles.find((p) => p.id === activeProfileId && isChildRole(p.role))
      : profiles.find((p) => p.id === monitoredUserId && isChildRole(p.role))) ||
    profiles.find((p) => isChildRole(p.role)) ||
    profiles[0];

  const isKid = userProfile.role === "schoolchild";
  const isOwner = isChildRole(currentRole) && userProfile.id === activeProfileId;
  const isCold = Boolean(userProfile.isColdStreakMode);
  const section = sectionOfPath(pathname);
  const isPortal = section === "portal";
  const isPetsPage = section === "pet";

  // Pengingat dari keluarga dianggap terbaca saat pemilik akun membuka aplikasi.
  useEffect(() => {
    if (isOwner) markRemindersSeen(userProfile.id);
  }, [isOwner, userProfile.id, markRemindersSeen]);

  const userTransactions = useMemo(
    () => transactions.filter((t) => t.user_id === userProfile.id),
    [transactions, userProfile.id]
  );

  const speciesInfo = getSpeciesInfo(userProfile.activeSpecies || "chubby_cat");
  const currentStage = userProfile.currentStage || 1;
  const stageMeta = GROWTH_STAGE_META[currentStage] || GROWTH_STAGE_META[1];
  const petName = userProfile.petCustomName || speciesInfo.defaultName;
  const levelInfo = getLevelFromXp(userProfile.xp);

  // Dipakai untuk wajah maskot di dialog konfirmasi keluar.
  const report = analyzeSpendingDetective({
    transactions: userTransactions,
    monthlyBudgetTarget: userProfile.monthly_budget_target,
    monthlySavingTarget: userProfile.monthly_saving_target,
    userLevel: levelInfo.level,
    currentStage,
    petCustomName: petName,
    isProudComboActive,
  });

  /** Nyalakan overlay loading seketika saat klik navigasi (bukan menunggu halaman selesai). */
  const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    soundEffects.tactileClick();
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    if (href.split("?")[0] === pathname) return;
    triggerActionLoading(6000);
  };

  const openPrimaryAction = () => {
    soundEffects.tactileClick();
    if (isKid) setStoryModalOpen(true);
    else setTransactionDrawerOpen(true);
  };

  return (
    <div className="min-h-screen text-[#3D352E] pb-28 lg:pb-12 overflow-x-hidden">
      <PageTransitionLoader />
      <GamificationFX />
      <FloatingRewardBanner />
      <TransactionDrawer />
      <PointCashoutModal />
      <StreakCalendarModal />
      <AccessoryDropModal />
      <SavingsVaultModal />
      <FinanceNotifier userId={userProfile.id} enabled={isOwner && !isKid} />
      <StoryTimeModal />

      {safeLogout.overlay}
      <CozyConfirmModal
        open={confirmExitOpen}
        onClose={() => setConfirmExitOpen(false)}
        onConfirm={() => {
          void safeLogout.run();
        }}
        title="Keluar & Ganti Akun?"
        description="Catatan terakhirmu disimpan ke server dulu, lalu kamu kembali ke Brankas Login. Kartu profilmu tetap tersimpan, jadi masuk lagi cukup dengan 4 angka PIN."
        confirmLabel="Ya, Ke Brankas Login"
        confirmVariant="peach"
        mochiStage={report.mochiStage}
        badgeText="Ganti Akun BukuDompet"
      />

      {/* Top Sticky HUD */}
      <header className="sticky top-0 z-40 bg-[#FFFDF9]/92 backdrop-blur-md border-b-2 border-[#E6DFD2]">
        <div className="max-w-[1240px] mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2 min-w-0">
          <Link
            href="/app"
            onClick={(e) => handleNavClick(e, "/app")}
            aria-label="BukuDompet — ke Portal"
            className="flex items-center gap-2 group shrink-0"
          >
            <BukuDompetLogo variant="mark" size="sm" className="sm:hidden w-10 h-10" />
            <BukuDompetLogo variant="full" size="sm" className="hidden sm:block h-10 w-auto" />
          </Link>

          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
            <span className="hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[#F7F3EB] border border-[#E6DFD2] text-xs font-display font-extrabold text-[#3D352E]">
              @{userProfile.username} • {petName}
            </span>

            <button
              type="button"
              onClick={() => {
                soundEffects.tactileClick();
                toggleBgm();
              }}
              aria-label={isBgmPlaying ? "Matikan musik latar" : "Nyalakan musik latar"}
              title={
                isBgmPlaying
                  ? "Matikan Musik Latar Cozy"
                  : "Nyalakan Musik Latar Cozy (Kalimba & Piano)"
              }
              className={cn(
                "px-2.5 sm:px-3 py-1.5 rounded-2xl border-2 border-b-[4px] active:border-b-[2px] active:translate-y-[2px] transition-all flex items-center gap-1.5 cursor-pointer shrink-0 font-display text-xs font-extrabold",
                isBgmPlaying
                  ? "bg-[#EFFBE6] border-[#C3EFA4] border-b-[#9EE070] text-[#2E6F00]"
                  : "bg-[#F7F3EB] border-[#E6DFD2] border-b-[#D4C9B4] text-[#7A6E65]"
              )}
            >
              {isBgmPlaying ? (
                <Volume2 className="w-4 h-4 text-[#58CC02]" aria-hidden="true" />
              ) : (
                <VolumeX className="w-4 h-4 text-[#7A6E65]" aria-hidden="true" />
              )}
              <span className="hidden md:inline">
                {isBgmPlaying ? "Musik: Nyala" : "Musik: Senyap"}
              </span>
            </button>

            {/* Catat Tabungan */}
            <button
              type="button"
              onClick={() => {
                soundEffects.tactileClick();
                setSavingsModalOpen(true);
              }}
              aria-label="Catat Tabungan"
              title="Catat Tabungan ke celengan"
              className="px-2.5 py-1.5 rounded-2xl bg-[#EEF8FF] hover:bg-[#DEF2FF] border-2 border-[#BCE3FF] border-b-[4px] border-b-[#89CAFF] active:border-b-[2px] active:translate-y-[2px] transition-all flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <CozyIcon name="cat_saving" size={20} />
              <span className="hidden md:inline font-display text-xs font-extrabold text-[#1565C0]">
                Tabungan
              </span>
            </button>

            {/* Streak Pill */}
            <button
              type="button"
              onClick={() => {
                soundEffects.tactileClick();
                if (isKid) setStreakCalendarOpen(true);
                else {
                  triggerActionLoading(6000);
                  router.push("/app/kas");
                }
              }}
              title={isCold ? "Streak padam. Catat hari ini untuk menghangatkannya lagi" : (isKid ? "Buka Kalender Streak dan Rekap Catatan" : "Buka Jurnal Kas: kalender dan ringkasan harian")}
              aria-label={`Streak ${userProfile.current_streak} hari${isCold ? ", padam" : ""}`}
              className={cn(
                "px-2.5 sm:px-3.5 py-1.5 rounded-2xl border-2 border-b-[4px] active:border-b-[2px] active:translate-y-[2px] transition-all flex items-center gap-1.5 cursor-pointer shrink-0",
                isCold
                  ? "bg-[#EBF3F9] hover:bg-[#DDEBF5] border-[#B8D4E8] border-b-[#8DB8D6]"
                  : "bg-[#FFFBEB] hover:bg-[#FFF5D1] border-[#FDE08D] border-b-[#F5C84C]"
              )}
            >
              {isCold ? (
                <Snowflake className="w-5 h-5 text-[#1E88E5]" aria-hidden="true" />
              ) : (
                <CozyIcon name="flame_streak" size={22} animated />
              )}
              <span
                className={cn(
                  "font-display font-extrabold tabular-nums text-xs sm:text-sm",
                  isCold ? "text-[#1B4F7A]" : "text-[#4A3500]"
                )}
              >
                {userProfile.current_streak}
              </span>
              <span className="hidden md:inline text-xs font-bold text-[#7A6E65]">Hari</span>
            </button>

            {/* Dompet Poin */}
            <motion.button
              type="button"
              animate={hudPulse ? { scale: [1, 1.18, 1] } : { scale: 1 }}
              transition={{ duration: 0.35 }}
              onClick={() => {
                soundEffects.tactileClick();
                setCashoutModalOpen(true);
              }}
              aria-label="Buka dompet poin"
              className="px-2.5 sm:px-3.5 py-1.5 rounded-2xl bg-[#FFC800] hover:bg-[#FFD22B] border-0 border-b-[4px] border-b-[#E5A400] active:border-b-[2px] active:translate-y-[2px] transition-all flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <CozyIcon name="coin_rupiah" size={20} />
              <RollingNumber
                value={userProfile.points_balance}
                suffix=" Poin"
                className="text-xs sm:text-sm text-[#4A3500]"
              />
            </motion.button>

            <motion.div
              animate={hudPulse ? { scale: [1, 1.16, 1] } : { scale: 1 }}
              transition={{ duration: 0.35 }}
              className="hidden sm:block shrink-0"
            >
              <Link
                href="/app/pets"
                onClick={(e) => handleNavClick(e, "/app/pets")}
                className="px-2.5 sm:px-3.5 py-1.5 rounded-2xl bg-[#EEF8FF] hover:bg-[#DEF2FF] border-2 border-[#BCE3FF] border-b-[4px] border-b-[#89CAFF] flex items-center gap-1.5 transition-all"
              >
                <CozyIcon name="xp_star" size={20} />
                <span className="font-display text-xs sm:text-sm font-extrabold text-[#1565C0]">
                  {stageMeta.name}
                </span>
              </Link>
            </motion.div>

            <button
              type="button"
              onClick={() => {
                soundEffects.tactileClick();
                setConfirmExitOpen(true);
              }}
              aria-label="Ganti akun atau keluar"
              title="Ganti Akun / Keluar ke Brankas Login"
              className="px-2.5 py-1.5 rounded-2xl bg-[#F7F3EB] hover:bg-[#FFEAE6] border-2 border-[#E6DFD2] border-b-[4px] border-b-[#D4C9B4] active:border-b-[2px] active:translate-y-[2px] transition-all cursor-pointer flex items-center gap-1 text-xs font-display font-extrabold text-[#3D352E] shrink-0"
            >
              <CozyIcon name="lock_cozy" size={18} />
              <span className="hidden xl:inline">Keluar</span>
            </button>
          </div>
        </div>
      </header>

      {/* Isi halaman: Portal = satu kolom lebar; ruang = menu samping + isi */}
      <div
        className={cn(
          "mx-auto px-3 sm:px-6 pt-5",
          isPortal ? "max-w-[900px]" : "max-w-[1240px] lg:grid lg:gap-6 items-start lg:grid-cols-[240px_minmax(0,1fr)]"
        )}
      >
        {!isPortal && (
          <Suspense fallback={null}>
            <SectionSidebar onNavClick={handleNavClick} onPrimary={openPrimaryAction} />
          </Suspense>
        )}
        <main className={cn("w-full mx-auto space-y-5 min-w-0", isPortal ? "" : isPetsPage ? "max-w-full" : "max-w-[780px]")}>
          {!isPortal && (
            <Suspense fallback={null}>
              <SectionBackBar onNavClick={handleNavClick} />
            </Suspense>
          )}
          {children}
        </main>
      </div>

      {!isPortal && (
        <Suspense fallback={null}>
          <SectionBottomNav onNavClick={handleNavClick} onPrimary={openPrimaryAction} />
        </Suspense>
      )}
    </div>
  );
}

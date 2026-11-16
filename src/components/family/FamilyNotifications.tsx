"use client";

/**
 * Halaman Notifikasi (V5.7): hal-hal yang butuh perhatianmu, dipisah dari feed supaya feed tetap tenang.
 *   1. Status streak-mu (padam / hampir padam / aman)   2. Pengingat dari keluarga
 *   3. Anggota keluarga yang belum mencatat hari ini    4. Pemberitahuan sistem (uang masuk, dompet, tutup buku, dll.)
 */
import React, { useMemo } from "react";
import { CozyIcon, type IconName } from "@/components/illustrations/CozyIcons";
import { GlyphInline } from "@/components/illustrations/GlyphIcons";
import { ColdStreakOverlayBadge } from "@/components/illustrations/DetectiveAndStoryAssets";
import { CozyCard, TactileButton } from "@/components/ui/CozyPrimitives";
import { FamilyAvatar } from "@/components/family/FamilyAvatar";
import { IncomingReminders, PendingBroadcasts } from "@/components/family/FamilyFeed";
import { isChildRole, useBukuDompetStore, type ProfileData } from "@/store/useBukuDompetStore";
import { shortName, useFamilyStore } from "@/store/useFamilyStore";
import type { FeedPost } from "@/lib/family-types";
import { localDateStr } from "@/lib/dates";
import { soundEffects } from "@/lib/sound-effects";

const SYSTEM_KINDS: FeedPost["kind"][] = ["income", "grant", "closing", "wallet", "saving", "pet_new", "pet_phase", "arcade", "pride"];
const SYSTEM_ICON: Partial<Record<FeedPost["kind"], IconName>> = {
  income: "coin_rupiah",
  grant: "coin_rupiah",
  closing: "cat_saving",
  wallet: "coin_rupiah",
  saving: "cat_saving",
  pet_new: "egg_nest",
  pet_phase: "pet_paw",
  arcade: "combo_sparkle",
  pride: "parent_heart",
};

function timeAgo(iso: string): string {
  const min = Math.floor(Math.max(0, Date.now() - new Date(iso).getTime()) / 60000);
  if (min < 1) return "baru saja";
  if (min < 60) return `${min} menit lalu`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr} jam lalu`;
  return `${Math.floor(hr / 24)} hari lalu`;
}

/** Jumlah notifikasi yang menunggu (untuk lencana menu dan kartu portal). */
export function useNotificationCount(viewerId: string): number {
  const profiles = useBukuDompetStore((s) => s.profiles);
  const transactions = useBukuDompetStore((s) => s.transactions);
  const stories = useFamilyStore((s) => s.stories);
  const reminders = useFamilyStore((s) => s.reminders);
  const today = localDateStr();
  return useMemo(() => {
    const me = profiles.find((p) => p.id === viewerId);
    if (!me) return 0;
    const recordedToday = (p: ProfileData) =>
      p.role === "schoolchild"
        ? stories.some((s) => s.userId === p.id && s.date === today)
        : transactions.some((t) => t.user_id === p.id && t.type !== "saving" && !t.backdated && t.transaction_date === today);
    let n = 0;
    if (me.isColdStreakMode) n += 1;
    else if (isChildRole(me.role) && !recordedToday(me)) n += 1;
    n += reminders.filter((r) => r.toId === viewerId && r.day === today).length;
    return n;
  }, [profiles, transactions, stories, reminders, viewerId, today]);
}

function StreakStatus({ viewer }: { viewer: ProfileData }) {
  const transactions = useBukuDompetStore((s) => s.transactions);
  const stories = useFamilyStore((s) => s.stories);
  const setTransactionDrawerOpen = useBukuDompetStore((s) => s.setTransactionDrawerOpen);
  const setStoryModalOpen = useBukuDompetStore((s) => s.setStoryModalOpen);
  const today = localDateStr();
  const isKid = viewer.role === "schoolchild";
  const recorded = isKid
    ? stories.some((s) => s.userId === viewer.id && s.date === today)
    : transactions.some((t) => t.user_id === viewer.id && t.type !== "saving" && !t.backdated && t.transaction_date === today);
  const cold = Boolean(viewer.isColdStreakMode);
  const act = () => {
    soundEffects.tactileClick();
    if (isKid) setStoryModalOpen(true);
    else setTransactionDrawerOpen(true);
  };

  if (cold) {
    return (
      <CozyCard tone="sky" className="p-4 flex items-center gap-3 flex-wrap">
        <ColdStreakOverlayBadge isCold className="w-20 h-20 shrink-0" />
        <div className="min-w-0 flex-1 space-y-1">
          <p className="font-display text-base font-extrabold text-[#12324D]">Streak Padam</p>
          <p className="text-xs font-bold text-[#1B4F7A] leading-relaxed">
            Apimu padam dan petmu kedinginan. {isKid ? "Tulis satu cerita hari ini" : "Catat kas hari ini"} untuk menyalakannya lagi.
          </p>
        </div>
        <TactileButton variant="matcha" size="md" onClick={act}>
          {isKid ? "Tulis Cerita" : "Catat Kas"}
        </TactileButton>
      </CozyCard>
    );
  }
  if (!recorded) {
    return (
      <CozyCard tone="honey" className="p-4 flex items-center gap-3 flex-wrap">
        <CozyIcon name="flame_streak" size={44} animated className="shrink-0" />
        <div className="min-w-0 flex-1 space-y-1">
          <p className="font-display text-base font-extrabold text-[#4A3500]">Streak {viewer.current_streak} hari hampir padam</p>
          <p className="text-xs font-bold text-[#4A3500]/80 leading-relaxed">Kamu belum {isKid ? "menulis cerita" : "mencatat kas"} hari ini. Selesaikan sebelum tengah malam.</p>
        </div>
        <TactileButton variant="matcha" size="md" onClick={act}>
          {isKid ? "Tulis Cerita" : "Catat Kas"}
        </TactileButton>
      </CozyCard>
    );
  }
  return (
    <CozyCard tone="matcha" className="p-4 flex items-center gap-3">
      <CozyIcon name="flame_streak" size={40} animated className="shrink-0" />
      <div className="min-w-0">
        <p className="font-display text-base font-extrabold text-[#173300]">Streak {viewer.current_streak} hari aman</p>
        <p className="text-xs font-bold text-[#173300]/80 leading-relaxed">Hari ini sudah tercatat. Sampai jumpa besok!</p>
      </div>
    </CozyCard>
  );
}

function SystemNotices() {
  const profiles = useBukuDompetStore((s) => s.profiles);
  const posts = useFamilyStore((s) => s.feedPosts);
  const items = useMemo(() => posts.filter((p) => SYSTEM_KINDS.includes(p.kind)).slice(0, 20), [posts]);
  return (
    <section className="space-y-2.5 min-w-0" aria-label="Pemberitahuan sistem">
      <h2 className="font-display text-base font-extrabold text-[#3D352E]">Pemberitahuan Sistem</h2>
      {items.length === 0 ? (
        <p className="rounded-2xl bg-[#F7F3EB] border-2 border-dashed border-[#D4C9B4] p-4 text-xs font-bold text-[#7A6E65] text-center">
          Belum ada pemberitahuan. Uang masuk, dompet baru, dan tutup buku akan muncul di sini.
        </p>
      ) : (
        <ul className="space-y-2">
          {items.map((p) => {
            const author = profiles.find((x) => x.id === p.authorId);
            const icon = SYSTEM_ICON[p.kind] ?? "check_badge";
            return (
              <li key={p.id} className="flex items-start gap-3 rounded-2xl bg-white border-2 border-[#E6DFD2] p-3 min-w-0">
                {author ? <FamilyAvatar profile={author} size={38} /> : <CozyIcon name={icon} size={30} />}
                <div className="min-w-0 flex-1">
                  <p className="text-xs sm:text-sm font-bold text-[#3D352E] leading-relaxed break-words">{p.text || (author ? shortName(author.display_name) : "Sistem")}</p>
                  <p className="text-[11px] font-bold text-[#7A6E65]">{timeAgo(p.createdAt)}</p>
                </div>
                <CozyIcon name={icon} size={22} className="shrink-0" />
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export function FamilyNotifications({ viewer }: { viewer: ProfileData }) {
  return (
    <div className="space-y-5 min-w-0">
      <div className="min-w-0">
        <h1 className="font-display text-xl sm:text-2xl font-extrabold text-[#3D352E] leading-snug">Notifikasi</h1>
        <p className="text-xs font-bold text-[#7A6E65] leading-snug">Streak, pengingat dari keluarga, dan kabar dari sistem.</p>
      </div>
      <StreakStatus viewer={viewer} />
      <IncomingReminders viewer={viewer} />
      <section className="space-y-2.5 min-w-0" aria-label="Keluarga yang belum mencatat">
        <h2 className="font-display text-base font-extrabold text-[#3D352E]">
          <GlyphInline name="users" /> Keluarga Hari Ini
        </h2>
        <PendingBroadcasts viewer={viewer} />
        <p className="text-[11px] font-bold text-[#7A6E65]">Anggota keluarga yang sudah mencatat tidak ditampilkan.</p>
      </section>
      <SystemNotices />
    </div>
  );
}

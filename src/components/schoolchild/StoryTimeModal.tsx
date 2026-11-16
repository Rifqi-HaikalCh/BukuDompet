"use client";

import React, { useState } from "react";
import { PenLine } from "@/components/illustrations/UiGlyphs";
import { useBukuDompetStore } from "@/store/useBukuDompetStore";
import { CozySheet } from "@/components/ui/CozySheet";
import { StoryGuide } from "@/components/schoolchild/StoryGuide";

/**
 * Waktu Cerita (Anak SD) sebagai lembar: dibuka dari tombol "Tulis Cerita" di menu dan dari Peta.
 * Isinya `StoryGuide` yang sama dengan halaman "Cerita Kamu": tantangan dari sistem, tiga pertanyaan pemandu, lalu judul.
 * Menyimpan = menyambung Streak, membuka batu pijakan hari ini, memberi Poin & Stage XP (cerita pertama hari itu),
 * dan membagikan kabar ke Beranda Keluarga.
 */
export function StoryTimeModal() {
  const isOpen = useBukuDompetStore((s) => s.isStoryModalOpen);
  const setOpen = useBukuDompetStore((s) => s.setStoryModalOpen);
  const profile = useBukuDompetStore((s) => s.profiles.find((p) => p.id === s.activeProfileId && p.role === "schoolchild"));
  // Tiap kali dibuka, pemandu mulai dari awal (formulir bersih).
  const [session, setSession] = useState(0);

  if (!profile) return null;

  return (
    <CozySheet
      open={isOpen}
      onOpenChange={(open) => {
        setOpen(open);
        if (!open) setSession((n) => n + 1);
      }}
      title="Waktu Cerita"
      description={`Ayo bercerita, ${profile.display_name.replace(/\s*\(.*?\)\s*/g, "")}! Aku temani langkah demi langkah.`}
      icon={<PenLine className="w-7 h-7 text-[#E5A400] shrink-0" aria-hidden="true" />}
      maxWidthClass="md:max-w-xl"
    >
      <StoryGuide key={session} profile={profile} onClose={() => setOpen(false)} />
    </CozySheet>
  );
}

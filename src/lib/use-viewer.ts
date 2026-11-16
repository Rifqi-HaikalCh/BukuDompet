"use client";

/** Profil pemilik akun yang sedang masuk (untuk ruang Chat dan Postingan). */
import { pickViewedChild } from "@/lib/active-child";
import { useBukuDompetStore } from "@/store/useBukuDompetStore";

export function useViewer() {
  const currentRole = useBukuDompetStore((s) => s.currentRole);
  const activeProfileId = useBukuDompetStore((s) => s.activeProfileId);
  const monitoredUserId = useBukuDompetStore((s) => s.monitoredUserId);
  const profiles = useBukuDompetStore((s) => s.profiles);
  return pickViewedChild({ currentRole, activeProfileId, monitoredUserId, profiles });
}

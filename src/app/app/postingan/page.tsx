"use client";

/** /app/postingan — kegiatan keluarga dan postingan pengguna (V5.7). Pengingat & streak ada di Notifikasi. */
import React from "react";
import { FamilyFeed, FeedResetBadge } from "@/components/family/FamilyFeed";
import { useViewer } from "@/lib/use-viewer";

export default function PostinganPage() {
  const viewer = useViewer();
  return (
    <div className="space-y-4 min-w-0">
      <div className="space-y-2">
        <h1 className="font-display text-xl sm:text-2xl font-extrabold text-[#3D352E] leading-snug">Postingan Keluarga</h1>
        <FeedResetBadge />
      </div>
      <FamilyFeed viewer={viewer} showAlerts={false} />
    </div>
  );
}

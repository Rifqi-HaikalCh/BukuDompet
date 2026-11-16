"use client";

/** /app/postingan/notifikasi — streak padam dan pemberitahuan sistem (V5.7). */
import React from "react";
import { FamilyNotifications } from "@/components/family/FamilyNotifications";
import { useViewer } from "@/lib/use-viewer";

export default function NotifikasiPage() {
  const viewer = useViewer();
  return <FamilyNotifications viewer={viewer} />;
}

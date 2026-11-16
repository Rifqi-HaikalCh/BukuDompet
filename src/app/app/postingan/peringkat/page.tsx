"use client";

/** /app/postingan/peringkat — poin terbanyak dan streak terbanyak (V5.7). */
import React from "react";
import { FamilyLeaderboard } from "@/components/family/FamilyLeaderboard";
import { useViewer } from "@/lib/use-viewer";

export default function PeringkatPage() {
  const viewer = useViewer();
  return <FamilyLeaderboard viewerId={viewer.id} />;
}

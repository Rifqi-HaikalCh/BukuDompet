"use client";

/** /app/kas — Jurnal Kas (V5.7). Anak SD memakai Jalur Cerita di /app/journey. */
import React from "react";
import { CashJournal } from "@/components/journey/CashJournal";
import { SoftRedirect } from "@/components/ui/SoftRedirect";
import { useViewedUser } from "@/lib/use-viewed-user";

export default function KasPage() {
  const { isKid } = useViewedUser();
  if (isKid) return <SoftRedirect to="/app/journey" label="Jalur Cerita" />;
  return <CashJournal />;
}

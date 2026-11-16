"use client";

/** /app/kas/dompet — Dompet, Celengan, dan Kebutuhan Darurat (V5.7). Anak SD memakai Celengan di Jalur Cerita. */
import React, { useEffect, useState } from "react";
import { WalletHub, type HubTab } from "@/components/wallet/WalletHub";
import { MyTargetsCard } from "@/components/wallet/MyTargetsSheet";
import { SoftRedirect } from "@/components/ui/SoftRedirect";
import { useViewedUser } from "@/lib/use-viewed-user";

export default function DompetPage() {
  const { isKid, profile } = useViewedUser();
  const [tab, setTab] = useState<HubTab>("dompet");

  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("tab");
    if (q === "celengan" || q === "darurat" || q === "dompet") setTab(q);
  }, []);

  if (isKid) return <SoftRedirect to="/app/journey?tab=piggy" label="Celengan Impianku" />;
  return (
    <div className="space-y-5 min-w-0">
      <div className="min-w-0">
        <h1 className="font-display text-xl sm:text-2xl font-extrabold text-[#3D352E] leading-snug">Dompet &amp; Celengan</h1>
        <p className="text-xs font-bold text-[#7A6E65] leading-snug">Atur uang bulanan ke dompet, tabung ke celengan, dan ajukan kebutuhan darurat.</p>
      </div>
      <MyTargetsCard userId={profile.id} />
      <WalletHub userId={profile.id} initialTab={tab} />
    </div>
  );
}

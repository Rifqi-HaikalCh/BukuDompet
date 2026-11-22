"use client";

/** /app/kas/dompet — Dompet, Celengan, dan Kebutuhan Darurat (V6.0: Target Bulananku pindah ke Buku Jurnal). Anak SD memakai Celengan di Jalur Cerita. */
import React, { useEffect, useState } from "react";
import { WalletHub, type HubTab } from "@/components/wallet/WalletHub";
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
    <WalletHub
      userId={profile.id}
      initialTab={tab}
      heading={{ title: "Dompet & Celengan", subtitle: "Atur uang bulanan ke dompet, tabung ke celengan, dan ajukan kebutuhan darurat." }}
    />
  );
}

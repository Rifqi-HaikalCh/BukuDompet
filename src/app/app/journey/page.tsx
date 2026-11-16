"use client";

/**
 * /app/journey — menu Cerita untuk Anak SD (tanpa tab = Cerita Kamu; ?tab=games | piggy | map). Pengguna dewasa dialihkan ke ruang Kas (V5.7):
 *   ?tab=dompet  → /app/kas/dompet      ?tab=detective → /app/kas      lainnya → /app/kas/peta
 */
import React, { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { JourneyView } from "@/components/journey/JourneyView";
import { SoftRedirect } from "@/components/ui/SoftRedirect";
import { useViewedUser } from "@/lib/use-viewed-user";

function adultKasTarget(tab: string | null): { to: string; label: string } {
  if (tab === "dompet" || tab === "wallet") return { to: "/app/kas/dompet", label: "Dompet & Celengan" };
  if (tab === "detective") return { to: "/app/kas", label: "Jurnal Kas" };
  return { to: "/app/kas/peta", label: "Peta Jalur" };
}

export default function JourneyPage() {
  return (
    <Suspense fallback={null}>
      <JourneyPageInner />
    </Suspense>
  );
}

function JourneyPageInner() {
  const { isKid } = useViewedUser();
  const search = useSearchParams();
  const router = useRouter();
  const [target, setTarget] = useState<{ to: string; label: string } | null>(null);

  useEffect(() => {
    if (isKid) return;
    const next = adultKasTarget(new URLSearchParams(window.location.search).get("tab"));
    setTarget(next);
    router.replace(next.to);
  }, [isKid, router]);

  if (!isKid) return target ? <SoftRedirect to={target.to} label={target.label} /> : null;
  return <JourneyView tab={search.get("tab")} />;
}

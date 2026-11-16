"use client";

/** /app/kas/peta — Peta Perjalanan Kas (V5.7). Anak SD memakai Jalur Cerita. */
import React from "react";
import { JourneyView } from "@/components/journey/JourneyView";
import { SoftRedirect } from "@/components/ui/SoftRedirect";
import { useViewedUser } from "@/lib/use-viewed-user";

export default function PetaPage() {
  const { isKid } = useViewedUser();
  if (isKid) return <SoftRedirect to="/app/journey?tab=map" label="Peta Petualangan" />;
  return <JourneyView lock="map" />;
}

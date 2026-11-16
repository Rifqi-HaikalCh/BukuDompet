"use client";

/**
 * /app — Portal (V5.7). Kartu besar ke lima ruang: Kas, Chat, Postingan, Pet, Misi.
 * Beranda Keluarga lama dipecah menjadi /app/postingan (feed), /app/postingan/peringkat dan /app/chat.
 */
import React from "react";
import { PortalHome } from "@/components/portal/PortalHome";

export default function PortalPage() {
  return <PortalHome />;
}

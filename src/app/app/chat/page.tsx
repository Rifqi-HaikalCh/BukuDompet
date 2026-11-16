"use client";

/** /app/chat — Chat Keluarga (V5.7). Satu fokus: ngobrol. */
import React from "react";
import { FamilyChat } from "@/components/family/FamilyChat";
import { useViewer } from "@/lib/use-viewer";

export default function ChatPage() {
  const viewer = useViewer();
  return (
    <div className="space-y-4 min-w-0">
      <FamilyChat viewerId={viewer.id} />
    </div>
  );
}

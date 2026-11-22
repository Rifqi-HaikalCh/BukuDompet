"use client";

/**
 * Menu profil di header (V6.1): satu tombol bergambar pet menggantikan deretan tombol Musik, Tabungan, Fase pet,
 * nama akun, dan Keluar agar header tidak ramai. Tutup dengan klik di luar, tombol Esc, atau memilih menu.
 */
import React, { useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { GlyphIcon, type GlyphName } from "@/components/illustrations/GlyphIcons";
import { cn } from "@/lib/utils";

type Item = { id: string; icon: GlyphName; label: string; hint?: string; onClick: () => void; tone?: string; on?: boolean };

export function ProfileMenu({
  name,
  username,
  petName,
  stageName,
  avatar,
  music,
  onMusic,
  onSaving,
  onPet,
  onExit,
}: {
  name: string;
  username: string;
  petName: string;
  stageName: string;
  avatar: React.ReactNode;
  music: boolean;
  onMusic: () => void;
  onSaving: () => void;
  onPet: () => void;
  onExit: () => void;
}) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const items: Item[] = [
    { id: "music", icon: music ? "volume_on" : "volume_off", label: music ? "Musik: nyala" : "Musik: senyap", hint: "Ketuk untuk mengganti", onClick: onMusic, on: music },
    { id: "saving", icon: "piggy", label: "Catat tabungan", hint: "Masukkan uang ke celengan", onClick: onSaving },
    { id: "pet", icon: "paw", label: `Pet: ${petName}`, hint: stageName, onClick: onPet },
    { id: "exit", icon: "lock", label: "Ganti akun / keluar", onClick: onExit, tone: "text-[#B0321F] hover:bg-[#FFF2F0]" },
  ];

  return (
    <div ref={wrap} className="relative shrink-0">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={`Menu profil ${name}`}
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "h-10 pl-1 pr-2 rounded-2xl border-2 border-b-[4px] flex items-center gap-1 cursor-pointer transition-all active:border-b-[2px] active:translate-y-[2px]",
          open ? "bg-[#EEF8FF] border-[#9BD3FF] border-b-[#38B6FF]" : "bg-[#F7F3EB] border-[#E6DFD2] border-b-[#D4C9B4] hover:bg-white"
        )}
      >
        <span className="w-8 h-8 rounded-xl bg-white border border-[#E6DFD2] overflow-hidden grid place-items-center">{avatar}</span>
        <motion.span animate={{ rotate: open ? 180 : 0 }} className="grid place-items-center">
          <GlyphIcon name="chevron_down" size={14} />
        </motion.span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            id={menuId}
            role="menu"
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 top-[calc(100%+8px)] w-64 max-w-[calc(100vw-24px)] rounded-3xl bg-[#FFFDF9] border-2 border-[#E6DFD2] border-b-[5px] border-b-[#D4C9B4] shadow-xl p-2 z-50 origin-top-right"
          >
            <div className="flex items-center gap-2.5 px-2 py-2 mb-1 border-b-2 border-dashed border-[#EFE8DA]">
              <span className="w-11 h-11 rounded-2xl bg-[#F6FBFF] border-2 border-[#DCEBF5] overflow-hidden grid place-items-center shrink-0">{avatar}</span>
              <span className="min-w-0">
                <span className="block font-display text-sm font-extrabold text-[#3D352E] truncate">{name}</span>
                <span className="block text-[11px] font-bold text-[#7A6E65] truncate">@{username}</span>
              </span>
            </div>
            {items.map((it) => (
              <button
                key={it.id}
                type="button"
                role="menuitem"
                onClick={() => {
                  if (it.id !== "music") setOpen(false);
                  it.onClick();
                }}
                className={cn("w-full flex items-center gap-2.5 px-2 py-2 rounded-2xl text-left cursor-pointer hover:bg-[#F7F3EB] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#38B6FF]", it.tone ?? "text-[#3D352E]")}
              >
                <span className={cn("w-8 h-8 rounded-xl grid place-items-center shrink-0 border-2", it.on ? "bg-[#EFFBE6] border-[#C3EFA4]" : "bg-white border-[#EFE8DA]")}>
                  <GlyphIcon name={it.icon} size={20} />
                </span>
                <span className="min-w-0">
                  <span className="block font-display text-[13px] font-extrabold leading-tight truncate">{it.label}</span>
                  {it.hint && <span className="block text-[11px] font-bold text-[#7A6E65] leading-tight truncate">{it.hint}</span>}
                </span>
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

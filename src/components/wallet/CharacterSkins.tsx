"use client";

/**
 * Karakter celengan, bingkai latar, dan pemilih tampilan (V5.7).
 * Pengguna memilih karakter (dompet: Dompi/Kiko/Pundi; celengan: Pipo/Rubi/Miko/Uci/Kero/Cici) dan warna latar
 * saat membuka dompet atau celengan.
 */
import React, { useEffect, useState } from "react";
import { CozySheet } from "@/components/ui/CozySheet";
import { TactileButton } from "@/components/ui/CozyPrimitives";
import { GlyphInline } from "@/components/illustrations/GlyphIcons";
import { WalletIllustration } from "@/components/wallet/WalletIllustration";
import { PiggyBankIllustration, isMochiPiggy } from "@/components/wallet/MochiCharacters";
import {
  PIGGY_CHARACTERS,
  SKIN_BACKGROUNDS,
  WALLET_CHARACTERS,
  bgById,
  characterById,
  normalizeSkin,
  type Skin,
} from "@/lib/skins";
import { soundEffects } from "@/lib/sound-effects";
import { cn } from "@/lib/utils";


/* ───────────────────────── Celengan karakter ───────────────────────── */

export function PiggyCharacter({
  character,
  pct,
  className,
  label,
  shaking = false,
  animated = true,
}: {
  character: string;
  /** Terisi 0..100. */
  pct: number;
  className?: string;
  label?: string;
  shaking?: boolean;
  /** Matikan gerak (mis. gambar kecil di daftar pilihan). */
  animated?: boolean;
}) {
  const def = characterById("piggy", character);
  const p = Math.max(0, Math.min(100, pct));
  const text = label ?? `Celengan ${def.label} terisi ${Math.round(p)} persen${p >= 100 ? ", sudah penuh" : ""}`;
  return <PiggyBankIllustration variant={isMochiPiggy(def.id) ? def.id : "pipo"} pct={p} className={className} label={text} shaking={shaking} animated={animated} />;
}

/* ───────────────────────── Bingkai latar ───────────────────────── */

export function SkinStage({ bg, children, className, rounded = "rounded-2xl" }: { bg: string; children: React.ReactNode; className?: string; rounded?: string }) {
  const def = bgById(bg);
  return (
    <div style={{ background: def.css, color: def.ink }} className={cn("border-2 border-[#3D352E]/10 overflow-hidden", rounded, className)}>
      {children}
    </div>
  );
}

/* ───────────────────────── Pemilih tampilan ───────────────────────── */

export function SkinPickerSheet({
  open,
  onOpenChange,
  kind,
  title,
  value,
  pct,
  onSave,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  kind: "wallet" | "piggy";
  title: string;
  value: Partial<Skin> | undefined;
  /** Isi untuk pratinjau (0..100). */
  pct: number;
  onSave: (skin: Skin) => void;
}) {
  const initial = normalizeSkin(kind, value);
  const [draft, setDraft] = useState<Skin>(initial);
  // Setiap kali sheet dibuka (untuk dompet/celengan yang mana pun), mulai dari pilihan yang tersimpan.
  useEffect(() => {
    if (open) setDraft(normalizeSkin(kind, value));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  const list = kind === "wallet" ? WALLET_CHARACTERS : PIGGY_CHARACTERS;

  const groups = [{ title: "Keluarga Mochi", items: list }];

  const preview = (character: string, size: string, animated = true) =>
    kind === "wallet" ? (
      <WalletIllustration ratio={Math.max(0.15, pct / 100)} character={character} className={size} animated={animated} />
    ) : (
      <PiggyCharacter character={character} pct={pct} className={size} animated={animated} />
    );

  return (
    <CozySheet
      open={open}
      onOpenChange={(o) => {
        if (o) setDraft(normalizeSkin(kind, value));
        onOpenChange(o);
      }}
      title={kind === "wallet" ? "Ganti Karakter Dompet" : "Ganti Karakter Celengan"}
      description={`Untuk ${kind === "wallet" ? "dompet" : "impian"} "${title}". Pilih karakter dan warna latar kesukaanmu.`}
      icon={<GlyphInline name="wand" className="w-7 h-7" />}
      maxWidthClass="md:max-w-lg"
      footer={
        <TactileButton
          type="button"
          variant="matcha"
          size="lg"
          fullWidth
          onClick={() => {
            soundEffects.coinChime();
            onSave(draft);
            onOpenChange(false);
          }}
        >
          Simpan Tampilan
        </TactileButton>
      }
    >
      <div className="space-y-4">
        <SkinStage bg={draft.bg} className="px-4 pt-10 pb-4 flex justify-center" rounded="rounded-3xl">
          <div className="w-44">{preview(draft.character, "w-full")}</div>
        </SkinStage>
        <p className="text-center font-display text-sm font-extrabold text-[#3D352E]">
          {characterById(kind, draft.character).label}
          <span className="block text-[11px] font-bold text-[#7A6E65]">Sentuh karakternya untuk melihat ia beraksi</span>
        </p>

        {groups.map((g) => (
          <div key={g.title}>
            <p className="mb-1.5 text-xs font-display font-extrabold text-[#7A6E65]">{g.title}</p>
            <div className="grid grid-cols-3 gap-2">
              {g.items.map((c) => {
                const on = draft.character === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => {
                      soundEffects.tactileClick();
                      setDraft((d) => ({ ...d, character: c.id }));
                    }}
                    className={cn(
                      "rounded-2xl border-2 px-2 pt-3 pb-2 flex flex-col items-center gap-0.5 cursor-pointer min-w-0",
                      on ? "bg-white border-[#58CC02] border-b-[4px] border-b-[#46A302]" : "bg-[#F7F3EB] border-[#E6DFD2]"
                    )}
                  >
                    <span className="w-16 block pointer-events-none">{preview(c.id, "w-full", false)}</span>
                    <span className="text-[11px] font-display font-extrabold text-[#3D352E] leading-tight text-center">{c.label}</span>
                    {c.kind && <span className="text-[10px] font-bold text-[#7A6E65] leading-tight text-center">{c.kind}</span>}
                  </button>
                );
              })}
            </div>
          </div>
        ))}

        <div>
          <p className="mb-1.5 text-xs font-display font-extrabold text-[#7A6E65]">Warna latar</p>
          <div className="grid grid-cols-4 gap-2" role="group" aria-label="Warna latar">
            {SKIN_BACKGROUNDS.map((b) => {
              const on = draft.bg === b.id;
              return (
                <button
                  key={b.id}
                  type="button"
                  aria-pressed={on}
                  aria-label={b.label}
                  onClick={() => {
                    soundEffects.tactileClick();
                    setDraft((d) => ({ ...d, bg: b.id }));
                  }}
                  className={cn("rounded-2xl border-2 p-1 cursor-pointer", on ? "border-[#58CC02] border-b-[4px] border-b-[#46A302]" : "border-[#E6DFD2]")}
                >
                  <span style={{ background: b.css }} className="block h-10 rounded-xl border border-[#3D352E]/10" />
                  <span className="block mt-1 text-[10px] font-display font-extrabold text-[#3D352E] text-center">{b.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </CozySheet>
  );
}

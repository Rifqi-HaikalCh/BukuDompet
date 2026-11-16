"use client";

/**
 * Pintu masuk ilustrasi dompet (V6). Semua dompet digambar oleh keluarga Mochi (`MochiCharacters.tsx`):
 * Dompi (kulit lipat), Kiko (dompet koin), Pundi (kantong serut). Dompet kaca dan dompet karakter lama
 * sudah dihapus; pilihan lama yang tersimpan otomatis jatuh ke Dompi.
 *
 * Tanpa `character`, dompet tampil sebagai Dompi dengan warna kulit mengikuti jenis dompet.
 */
import React from "react";
import type { WalletType } from "@/lib/finance/types";
import { characterById } from "@/lib/skins";
import { LeatherWalletIllustration, isMochiWallet, type LeatherTone, type MochiMood } from "@/components/wallet/MochiCharacters";

export { LeatherWalletIllustration, PiggyBankIllustration } from "@/components/wallet/MochiCharacters";
export type { LeatherWalletIllustrationProps, PiggyBankIllustrationProps, MochiMood, MochiWalletId, MochiPiggyId } from "@/components/wallet/MochiCharacters";

export type WalletMood = "happy" | "worried" | "empty" | "sleepy";

/** Warna kulit Dompi bawaan per jenis dompet (dipakai bila pengguna belum memilih karakter). */
const TYPE_LEATHER: Record<string, LeatherTone> = {
  operational: "terakota",
  commitment: "kopi",
  emergency: "merona",
  savings: "zaitun",
  grant: "madu",
};

export const walletToneKey = (type: WalletType): string => (type in TYPE_LEATHER ? type : "operational");

/** Suasana dompet dari sisa saldo: ≥35% senang, 10–35% cemas, <10% pusing, 0 alokasi mengantuk. */
export function moodOf(remainingRatio: number, allocated: number): WalletMood {
  if (allocated <= 0) return "sleepy";
  if (remainingRatio >= 0.35) return "happy";
  if (remainingRatio >= 0.1) return "worried";
  return "empty";
}

export interface WalletIllustrationProps {
  type?: WalletType;
  /** Sisa saldo / alokasi, 0..1. */
  ratio: number;
  allocated?: number;
  locked?: boolean;
  /** Berubah setiap kali ada isi ulang agar animasi diputar lagi. */
  pulseKey?: number;
  /** Tutup terbuka & isi mengipas (mis. saat dompet baru dibuka atau disorot). */
  open?: boolean;
  /** Dompet baru: muncul membesar dengan pegas. */
  entrance?: boolean;
  className?: string;
  label?: string;
  /** Karakter dompet (lihat `WALLET_CHARACTERS`). Kosong = Dompi berwarna sesuai jenis dompet. */
  character?: string;
  /** Lebar dalam px. Kosong = mengikuti lebar wadah. */
  size?: number;
  /** Matikan untuk gambar diam. Default true. */
  animated?: boolean;
  /** Paksa suasana hati; kosong = dihitung dari sisa saldo. */
  mood?: MochiMood;
  /** Dipanggil saat pengguna menyentuh / mengarahkan kursor ke karakter. */
  onInteract?: () => void;
}

export function WalletIllustration({ type = "operational", ratio, allocated = 1, locked = false, pulseKey = 0, open = false, entrance = false, className, label, character, size, animated, mood, onInteract }: WalletIllustrationProps) {
  const picked = character ? characterById("wallet", character) : null;
  return (
    <LeatherWalletIllustration
      variant={picked && isMochiWallet(picked.id) ? picked.id : "dompi"}
      leather={picked ? undefined : TYPE_LEATHER[walletToneKey(type)]}
      ratio={Math.max(0, Math.min(1, ratio))}
      allocated={allocated}
      locked={locked}
      pulseKey={pulseKey}
      open={open}
      entrance={entrance}
      className={className}
      label={label}
      size={size}
      animated={animated}
      mood={mood}
      onInteract={onInteract}
    />
  );
}

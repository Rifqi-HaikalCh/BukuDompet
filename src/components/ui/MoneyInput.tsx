"use client";

import React from "react";
import { cn } from "@/lib/utils";

export const FIELD_CLASS =
  "w-full px-3 py-2.5 rounded-2xl border-2 border-[#E6DFD2] border-b-[3px] border-b-[#D4C9B4] bg-white text-sm font-bold text-[#3D352E] placeholder:text-[#B8AC9A] focus:outline-none focus:border-[#38B6FF] focus:border-b-[#1E88E5]";

/** Pemisah ribuan Indonesia: 2000000 menjadi "2.000.000". Kosong tetap kosong. */
export const groupDigits = (v: string | number): string => {
  const d = String(v ?? "").replace(/\D/g, "");
  return d ? Number(d).toLocaleString("id-ID") : "";
};

/**
 * Kolom angka dengan titik ribuan saat mengetik (2.000.000). Pengganti input type=number di seluruh aplikasi:
 * `onChange` menerima string berisi angka saja, jadi nilai di state tetap bersih.
 */
export function GroupedNumberInput({
  value,
  onChange,
  maxDigits = 12,
  className,
  ...rest
}: Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "type" | "min" | "max"> & {
  value: string | number;
  onChange: (digits: string) => void;
  maxDigits?: number;
}) {
  return (
    <input
      {...rest}
      type="text"
      inputMode="numeric"
      autoComplete="off"
      value={groupDigits(value)}
      onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, maxDigits))}
      className={cn("tabular-nums", className)}
    />
  );
}

/**
 * Kolom nominal Rupiah standar aplikasi (sama dengan "Nominal Total" di Catat Kas): label kapital kecil,
 * awalan "Rp", angka besar berfont display. Isi `digits` hanya angka; tampilan diberi titik ribuan.
 */
export function MoneyInput({
  value,
  onChange,
  label,
  placeholder = "0",
  className,
  id,
  hint,
}: {
  value: string;
  onChange: (digits: string) => void;
  label?: string;
  placeholder?: string;
  className?: string;
  id?: string;
  hint?: string;
}) {
  return (
    <div className={cn("block min-w-0", className)}>
      {label && (
        <label htmlFor={id} className="block text-xs font-display font-extrabold uppercase tracking-wider text-[#7A6E65] mb-1.5">
          {label}
        </label>
      )}
      <div className="relative">
        <span className="absolute left-4 top-1/2 -translate-y-1/2 font-display font-extrabold text-[#7A6E65]">Rp</span>
        <GroupedNumberInput
          id={id}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          className="w-full pl-11 pr-4 py-3 rounded-2xl border-2 border-[#E6DFD2] bg-white font-display font-extrabold text-xl text-[#3D352E] placeholder:text-[#C9BFAE] focus:outline-none focus:border-[#38B6FF]"
        />
      </div>
      {hint && <p className="mt-1 text-[11px] font-bold text-[#7A6E65] leading-snug">{hint}</p>}
    </div>
  );
}

export const toInt = (digits: string): number => Number(digits.replace(/\D/g, "")) || 0;

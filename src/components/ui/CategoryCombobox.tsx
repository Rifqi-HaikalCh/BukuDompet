"use client";

/**
 * Kolom kategori yang bisa DIKETIK sekaligus dibuka sebagai daftar (V5.8).
 * - Mengetik menyaring & mengurutkan rekomendasi (nama, kata, dan kata kunci seperti "grab" → Transportasi).
 * - Tiap pilihan menampilkan dompet yang memegang kategori itu, jadi anak tahu uangnya akan diambil dari mana.
 * - Bila teks belum ada di daftar, muncul pilihan "Buat kategori …".
 * - Keyboard: ↑/↓ memilih, Enter memakai, Esc menutup. Pola ARIA combobox + listbox.
 */
import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CategoryIcon, getCategoryIconName } from "@/components/illustrations/CozyIcons";
import { GlyphInline } from "@/components/illustrations/GlyphIcons";
import { searchCategories, type CategoryOption } from "@/lib/finance/categories";
import type { SubWallet } from "@/lib/finance/types";
import { soundEffects } from "@/lib/sound-effects";
import { cn } from "@/lib/utils";
import { ChosenIcon, isKnownIcon } from "@/components/ui/CategoryIconPicker";

/** Ikon kategori: ikon pilihan pengguna, ikon bawaan, atau bulatan huruf berwarna untuk kategori buatan sendiri. */
export function CategoryBadge({ name, color, icon, size = 18, className }: { name: string; color?: string; icon?: string; size?: number; className?: string }) {
  if (isKnownIcon(icon)) return <ChosenIcon icon={icon} size={size} className={className} />;
  if (getCategoryIconName(name) !== "mystery_box") return <CategoryIcon category={name} size={size} className={className} />;
  return (
    <span
      aria-hidden
      className={cn("inline-grid place-items-center rounded-full font-display font-extrabold text-white shrink-0", className)}
      style={{ width: size, height: size, background: color ?? "#7A6E65", fontSize: Math.max(9, size * 0.5) }}
    >
      {name.trim().charAt(0).toUpperCase() || "?"}
    </span>
  );
}

export function CategoryCombobox({
  value,
  options,
  owners,
  onChange,
  onCreate,
  label,
  invalid,
  compact,
  autoFocus,
  unlinkedText = "belum ada dompet",
  warnUnlinked = true,
}: {
  value: string;
  options: CategoryOption[];
  owners?: Map<string, SubWallet>;
  onChange: (name: string) => void;
  /** Dipanggil dengan teks yang diketik bila pengguna memilih "Buat kategori". */
  onCreate?: (name: string) => void;
  label: string;
  invalid?: boolean;
  compact?: boolean;
  autoFocus?: boolean;
  /** Teks untuk kategori tanpa dompet, dan apakah perlu ditandai merah. */
  unlinkedText?: string;
  warnUnlinked?: boolean;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState<string | null>(null); // null = tidak sedang mengetik, tampilkan nilai
  const [hi, setHi] = useState(0);
  const wrapRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const current = options.find((o) => o.name === value);

  const results = useMemo(() => searchCategories(options, query ?? ""), [options, query]);
  const typed = (query ?? "").trim();
  const exact = options.some((o) => o.name.toLowerCase() === typed.toLowerCase());
  const canCreate = Boolean(onCreate) && typed.length > 0 && !exact;
  const total = results.length + (canCreate ? 1 : 0);

  useEffect(() => setHi(0), [query, open]);
  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) {
        setOpen(false);
        setQuery(null);
      }
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);

  const pick = (name: string) => {
    soundEffects.tactileClick();
    onChange(name);
    setQuery(null);
    setOpen(false);
  };
  const create = () => {
    if (!onCreate || !typed) return;
    onCreate(typed);
    setQuery(null);
    setOpen(false);
  };

  const onKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setHi((h) => Math.min(total - 1, h + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHi((h) => Math.max(0, h - 1));
    } else if (e.key === "Enter") {
      if (!open) return;
      e.preventDefault();
      if (hi < results.length) pick(results[hi].name);
      else if (canCreate) create();
    } else if (e.key === "Escape") {
      if (open) e.stopPropagation();
      setOpen(false);
      setQuery(null);
    }
  };

  const listId = `${id}-list`;
  return (
    <div ref={wrapRef} className="relative min-w-0">
      <div
        className={cn(
          "flex items-center gap-1.5 rounded-xl border-2 bg-white transition-colors",
          compact ? "px-2 py-1" : "px-2.5 py-1.5",
          invalid ? "border-[#FF8B7B] bg-[#FFF7F5]" : open ? "border-[#38B6FF]" : "border-[#E6DFD2] hover:border-[#BCE3FF]"
        )}
        onClick={() => {
          setOpen(true);
          inputRef.current?.focus();
        }}
      >
        <CategoryBadge name={query === null ? value : results[hi]?.name ?? value} color={query === null ? current?.color : results[hi]?.color ?? current?.color} icon={query === null ? current?.icon : results[hi]?.icon ?? current?.icon} size={compact ? 16 : 18} />
        <input
          ref={inputRef}
          role="combobox"
          aria-label={label}
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={open && total > 0 ? `${id}-opt-${hi}` : undefined}
          autoFocus={autoFocus}
          value={query ?? value}
          placeholder="Ketik atau pilih kategori"
          onFocus={(e) => {
            setOpen(true);
            setQuery("");
            requestAnimationFrame(() => e.target.select());
          }}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onKeyDown={onKey}
          className={cn(
            "flex-1 min-w-0 bg-transparent font-display font-extrabold text-[#3D352E] placeholder:text-[#B5A99A] placeholder:font-bold focus:outline-none",
            compact ? "text-[11px]" : "text-xs"
          )}
        />
        {owners && query === null && value && (
          <span className={cn("shrink-0 max-w-[45%] truncate text-[10px] font-bold", owners.get(value) || !warnUnlinked ? "text-[#7A6E65]" : "text-[#C83E2B]")}>
            {owners.get(value) ? `→ ${owners.get(value)!.name}` : unlinkedText}
          </span>
        )}
        <button
          type="button"
          tabIndex={-1}
          aria-label={open ? "Tutup daftar kategori" : "Buka daftar kategori"}
          onClick={(e) => {
            e.stopPropagation();
            setOpen((o) => !o);
            if (open) setQuery(null);
            else inputRef.current?.focus();
          }}
          className="shrink-0 p-0.5 rounded-md text-[#7A6E65] hover:bg-[#F7F3EB] cursor-pointer"
        >
          <motion.span animate={{ rotate: open ? 180 : 0 }} className="block">
            <GlyphInline name="chevron_down" className="w-3.5 h-3.5" />
          </motion.span>
        </button>
      </div>

      <AnimatePresence>
        {open && (
          <motion.ul
            id={listId}
            role="listbox"
            aria-label={label}
            initial={{ opacity: 0, y: -4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.14 }}
            className="absolute z-30 left-0 right-0 mt-1 max-h-56 overflow-y-auto overscroll-contain rounded-2xl border-2 border-[#E6DFD2] border-b-[4px] border-b-[#D4C9B4] bg-white p-1 shadow-lg"
          >
            {results.length === 0 && !canCreate && <li className="px-3 py-2 text-xs font-bold text-[#7A6E65]">Tidak ada kategori yang cocok.</li>}
            {results.map((o, i) => {
              const w = owners?.get(o.name);
              return (
                <li
                  key={o.name}
                  id={`${id}-opt-${i}`}
                  role="option"
                  aria-selected={o.name === value}
                  onPointerDown={(e) => e.preventDefault()}
                  onClick={() => pick(o.name)}
                  onMouseEnter={() => setHi(i)}
                  className={cn(
                    "flex items-center gap-2 px-2.5 py-2 rounded-xl cursor-pointer",
                    i === hi ? "bg-[#EEF8FF]" : "",
                    o.name === value && "font-extrabold"
                  )}
                >
                  <CategoryBadge name={o.name} color={o.color} icon={o.icon} size={18} />
                  <span className="flex-1 min-w-0 truncate text-xs font-display font-extrabold text-[#3D352E]">{o.name}</span>
                  {owners && (
                    <span className={cn("shrink-0 max-w-[45%] truncate text-[10px] font-bold", w || !warnUnlinked ? "text-[#7A6E65]" : "text-[#C83E2B]")}>
                      {w ? w.name : unlinkedText}
                    </span>
                  )}
                  {o.name === value && <GlyphInline name="check" className="w-3.5 h-3.5 text-[#46A302] shrink-0" />}
                </li>
              );
            })}
            {canCreate && (
              <li
                id={`${id}-opt-${results.length}`}
                role="option"
                aria-selected={false}
                onPointerDown={(e) => e.preventDefault()}
                onClick={create}
                onMouseEnter={() => setHi(results.length)}
                className={cn(
                  "flex items-center gap-2 px-2.5 py-2 rounded-xl cursor-pointer border-t border-dashed border-[#E6DFD2] mt-1",
                  hi === results.length ? "bg-[#EFFBE6]" : ""
                )}
              >
                <GlyphInline name="plus" className="w-4 h-4 text-[#46A302]" />
                <span className="text-xs font-display font-extrabold text-[#2E6F00] truncate">Buat kategori “{typed}”</span>
              </li>
            )}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}

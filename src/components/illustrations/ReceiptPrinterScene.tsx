"use client";

/**
 * Ilustrasi "mesin struk" untuk modal Catat Jurnal Kas (V5.8).
 * Setiap barang yang diisi keluar sebagai baris baru dari mesin, koin melompat tiap total berubah,
 * dan pet di sampingnya memberi satu kalimat petunjuk saja (bukan blok info panjang).
 * Menghormati prefers-reduced-motion lewat `useReducedMotion`.
 */
import React from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { CozyIcon } from "@/components/illustrations/CozyIcons";
import { formatRupiah } from "@/components/ui/CozyPrimitives";

export interface ReceiptLine {
  key: string;
  label: string;
  amount: number;
  color: string;
}

export function ReceiptPrinterScene({
  lines,
  total,
  tone,
  pet,
  hint,
  celebrate,
}: {
  lines: ReceiptLine[];
  total: number;
  tone: "expense" | "income";
  pet?: React.ReactNode;
  hint?: string;
  celebrate?: boolean;
}) {
  const reduce = useReducedMotion();
  const shown = lines.slice(-5);
  const hidden = lines.length - shown.length;
  const totalColor = tone === "income" ? "#2E6F00" : "#C83E2B";

  return (
    <div className="relative rounded-3xl bg-gradient-to-b from-[#EEF8FF] to-[#FFFDF9] border-2 border-[#E6DFD2] p-3 pt-4 overflow-hidden">
      {/* awan & kilau latar */}
      <motion.span
        aria-hidden
        className="absolute -left-6 top-3 h-6 w-16 rounded-full bg-white/80"
        animate={reduce ? undefined : { x: [0, 14, 0] }}
        transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.span
        aria-hidden
        className="absolute right-3 top-9 h-4 w-10 rounded-full bg-white/70"
        animate={reduce ? undefined : { x: [0, -10, 0] }}
        transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
      />

      <div className="relative flex items-end gap-2">
        {/* Mesin struk + kertas */}
        <div className="flex-1 min-w-0 flex flex-col items-center">
          <div className="relative w-full max-w-[280px] h-11 rounded-2xl bg-[#3D352E] border-b-[5px] border-b-[#241F1A] flex items-center px-3 gap-1.5">
            <motion.span
              aria-hidden
              className="w-2.5 h-2.5 rounded-full"
              style={{ background: celebrate ? "#FFC800" : "#58CC02" }}
              animate={reduce ? undefined : { opacity: [1, 0.35, 1] }}
              transition={{ duration: 1.4, repeat: Infinity }}
            />
            <span className="w-2.5 h-2.5 rounded-full bg-[#FF8B7B]/70" aria-hidden />
            <span className="ml-auto text-[10px] font-display font-extrabold uppercase tracking-wider text-[#E6DFD2]">Struk Kas</span>
            <span aria-hidden className="absolute -bottom-[5px] left-4 right-4 h-1.5 rounded-full bg-[#120F0C]" />
          </div>

          <div className="relative w-[92%] max-w-[250px] -mt-0.5">
            <motion.div
              layout
              className="bg-white border-x-2 border-[#E6DFD2] px-3 pt-2.5 pb-3 shadow-[0_6px_0_-2px_#E6DFD2]"
              style={{
                // tepi bawah bergerigi seperti struk sungguhan
                maskImage: "linear-gradient(#000 calc(100% - 8px), transparent 0), conic-gradient(from -45deg at bottom, #000 90deg, transparent 0) bottom / 12px 8px repeat-x",
                WebkitMaskImage:
                  "linear-gradient(#000 calc(100% - 8px), transparent 0), conic-gradient(from -45deg at bottom, #000 90deg, transparent 0) bottom / 12px 8px repeat-x",
              }}
            >
              {lines.length === 0 ? (
                <p className="py-2 text-center text-[11px] font-bold text-[#B5A99A]">Belum ada barang…</p>
              ) : (
                <div className="space-y-1">
                  {hidden > 0 && <p className="text-[10px] font-bold text-[#B5A99A]">+{hidden} barang di atas</p>}
                  <AnimatePresence initial={false}>
                    {shown.map((l) => (
                      <motion.div
                        key={l.key}
                        layout
                        initial={reduce ? { opacity: 0 } : { opacity: 0, y: -14 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ type: "spring", stiffness: 380, damping: 26 }}
                        className="flex items-center gap-1.5 text-[11px] font-bold text-[#3D352E]"
                      >
                        <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: l.color }} aria-hidden />
                        <span className="min-w-0 flex-1 truncate">{l.label}</span>
                        <span className="font-display font-extrabold tabular-nums shrink-0">{formatRupiah(l.amount)}</span>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
              )}
              <div className="mt-2 pt-1.5 border-t-2 border-dashed border-[#E6DFD2] flex items-center justify-between gap-1">
                <span className="text-[10px] font-display font-extrabold uppercase text-[#7A6E65]">Total</span>
                <motion.span
                  key={total}
                  initial={reduce ? undefined : { scale: 1.25, y: -2 }}
                  animate={{ scale: 1, y: 0 }}
                  transition={{ type: "spring", stiffness: 500, damping: 18 }}
                  className="font-display text-sm font-extrabold tabular-nums"
                  style={{ color: totalColor }}
                >
                  {tone === "income" ? "+" : "-"}
                  {formatRupiah(total)}
                </motion.span>
              </div>
            </motion.div>
          </div>
        </div>

        {/* Pet + koin melompat */}
        {pet !== undefined && (
        <div className="relative w-[60px] shrink-0 flex flex-col items-center">
          <AnimatePresence>
            {total > 0 && !reduce && (
              <motion.span
                key={`coin-${total}`}
                aria-hidden
                className="absolute -top-2 left-1/2 -ml-3"
                initial={{ y: 18, opacity: 0, rotate: -20 }}
                animate={{ y: [-4, -22, -10], opacity: [0, 1, 0], rotate: 20 }}
                transition={{ duration: 0.9, ease: "easeOut" }}
              >
                <CozyIcon name="coin_rupiah" size={24} />
              </motion.span>
            )}
          </AnimatePresence>
          <motion.div
            animate={reduce ? undefined : celebrate ? { y: [0, -8, 0], rotate: [0, -4, 4, 0] } : { y: [0, -3, 0] }}
            transition={{ duration: celebrate ? 0.9 : 2.6, repeat: Infinity, ease: "easeInOut" }}
            className="w-[60px] h-[70px] flex items-end justify-center"
          >
            {pet}
          </motion.div>
          {celebrate && !reduce && (
            <motion.span
              aria-hidden
              className="absolute -top-1 -right-1"
              initial={{ scale: 0 }}
              animate={{ scale: [0, 1.2, 1], rotate: [0, 20, 0] }}
              transition={{ duration: 0.6 }}
            >
              <CozyIcon name="combo_sparkle" size={22} animated />
            </motion.span>
          )}
        </div>
        )}
      </div>

      {/* Satu kalimat petunjuk dari pet */}
      {hint && (
      <AnimatePresence mode="wait">
        <motion.p
          key={hint}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          className="relative mt-3 rounded-2xl bg-white border-2 border-[#E6DFD2] px-3 py-2 text-xs font-bold text-[#3D352E] leading-snug text-center"
          aria-live="polite"
        >
          {hint}
        </motion.p>
      </AnimatePresence>
      )}
    </div>
  );
}

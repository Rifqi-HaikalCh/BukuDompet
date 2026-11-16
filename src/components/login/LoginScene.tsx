"use client";

/**
 * Panggung sambutan halaman masuk (V6): taman kecil yang hidup.
 *  - langit dengan matahari bersinar berputar, awan melayang, dan bendera pesta yang berayun;
 *  - bukit berumput dengan bunga bergoyang dan koin yang melayang;
 *  - tiga sahabat: Pipo si celengan, Mochi si pet, dan Dompi si dompet. Mereka turun bergiliran dengan pegas,
 *    bernapas dan berkedip saat diam, dan bereaksi saat disentuh;
 *  - balon ucapan Mochi berganti pesan dan mengikuti langkah masuk (memilih profil, mengetuk PIN, salah PIN).
 * Semua gerak mengikuti preferensi "kurangi gerak".
 */
import React, { useEffect, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { CustomizablePetAvatar, type PetMood } from "@/components/illustrations/PetAvatarSystem";
import { BukuDompetLogo } from "@/components/illustrations/BukuDompetLogo";
import { CozyIcon } from "@/components/illustrations/CozyIcons";
import { LeatherWalletIllustration, PiggyBankIllustration } from "@/components/wallet/MochiCharacters";
import { cn } from "@/lib/utils";

const IDLE_LINES = [
  "Halo! Siapa yang mau masuk hari ini?",
  "Pilih kartu profilmu, lalu ketuk PIN-nya ya!",
  "Pipo dan Dompi sudah menunggu catatanmu.",
];

const FLAG_COLORS = ["#FF8B7B", "#FFC800", "#58CC02", "#38B6FF", "#CE82FF"];
/** Titik gantung bendera di sepanjang tali (kurva Q dari (0,8) lewat (200,50) ke (400,8)). */
const FLAGS = Array.from({ length: 9 }, (_, i) => {
  const t = 0.1 + i * 0.1;
  return { x: 400 * t, y: 8 + 84 * t * (1 - t), color: FLAG_COLORS[i % FLAG_COLORS.length], i };
});

function Sun() {
  return (
    <svg viewBox="0 0 120 120" className="absolute -top-7 -right-5 w-32 sm:w-40" aria-hidden="true">
      <motion.g style={{ transformBox: "view-box", originX: "60px", originY: "60px" }} animate={{ rotate: 360 }} transition={{ duration: 44, repeat: Infinity, ease: "linear" }}>
        {Array.from({ length: 10 }, (_, i) => (
          <rect key={i} x={56.5} y={2} width={7} height={22} rx={3.5} fill="#FFE27A" opacity={0.85} transform={`rotate(${i * 36} 60 60)`} />
        ))}
      </motion.g>
      <motion.circle cx={60} cy={60} r={30} fill="#FFD23F" stroke="#E5A400" strokeWidth={3} style={{ transformBox: "view-box", originX: "60px", originY: "60px" }} animate={{ scale: [1, 1.05, 1] }} transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }} />
      <path d="M44 52 Q48 42 58 40" fill="none" stroke="#FFFDF7" strokeWidth={4} strokeLinecap="round" opacity={0.8} />
    </svg>
  );
}

function Bunting() {
  return (
    <svg viewBox="0 0 400 78" preserveAspectRatio="none" className="absolute top-0 left-0 w-full h-16 sm:h-20" aria-hidden="true">
      <path d="M0 8 Q200 50 400 8" fill="none" stroke="#3D352E" strokeWidth={2.4} strokeLinecap="round" opacity={0.55} />
      {FLAGS.map((f) => (
        <motion.path
          key={f.i}
          d={`M${f.x - 13} ${f.y - 1} L${f.x + 13} ${f.y - 1} L${f.x} ${f.y + 26}Z`}
          fill={f.color}
          stroke="#3D352E"
          strokeWidth={2}
          strokeLinejoin="round"
          style={{ transformBox: "view-box", originX: `${f.x}px`, originY: `${f.y}px` }}
          animate={{ rotate: [-7, 7, -7] }}
          transition={{ duration: 2.6 + (f.i % 3) * 0.4, repeat: Infinity, ease: "easeInOut", delay: f.i * 0.18 }}
        />
      ))}
    </svg>
  );
}

function Flower({ left, bottom, color, delay }: { left: string; bottom: string; color: string; delay: number }) {
  return (
    <motion.svg
      viewBox="0 0 30 44"
      className="absolute w-5 sm:w-6"
      style={{ left, bottom, transformOrigin: "50% 100%" }}
      animate={{ rotate: [-7, 7, -7] }}
      transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut", delay }}
      aria-hidden="true"
    >
      <path d="M15 44 V18" stroke="#46A302" strokeWidth={3} strokeLinecap="round" />
      <path d="M15 32 Q7 30 6 24" fill="none" stroke="#46A302" strokeWidth={3} strokeLinecap="round" />
      {[0, 72, 144, 216, 288].map((a) => (
        <ellipse key={a} cx={15} cy={6.5} rx={4.6} ry={6} fill={color} stroke="#3D352E" strokeWidth={1.4} transform={`rotate(${a} 15 14)`} />
      ))}
      <circle cx={15} cy={14} r={4} fill="#FFC800" stroke="#3D352E" strokeWidth={1.4} />
    </motion.svg>
  );
}

export interface LoginSceneProps {
  /** Nama profil yang sedang dipilih (brankas PIN terbuka). */
  selectedName?: string | null;
  /** Ada kesalahan (nama tak ditemukan / PIN salah): Mochi ikut cemas. */
  hasError?: boolean;
  /** Pintu brankas sedang terbuka: Mochi bersorak. */
  opening?: boolean;
  className?: string;
}

export function LoginScene({ selectedName, hasError = false, opening = false, className }: LoginSceneProps) {
  const [line, setLine] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setLine((i) => (i + 1) % IDLE_LINES.length), 4200);
    return () => clearInterval(t);
  }, []);

  const mood: PetMood = opening ? "proud" : hasError ? "worried" : selectedName ? "proud" : "happy";
  const speech = opening
    ? "Yeay, brankas terbuka! Ayo masuk!"
    : hasError
      ? "Ups, coba periksa lagi pelan-pelan ya."
      : selectedName
        ? `Hai ${selectedName}! Ketuk 4 angka PIN-mu ya.`
        : IDLE_LINES[line];

  const drop = (delay: number) => ({
    initial: { y: -70, opacity: 0, scale: 0.8 },
    animate: { y: 0, opacity: 1, scale: 1 },
    transition: { type: "spring" as const, stiffness: 240, damping: 13, delay },
  });

  return (
    <MotionConfig reducedMotion="user">
      <section
        aria-label="Sambutan BukuDompet"
        className={cn("relative overflow-hidden rounded-[2rem] border-2 border-[#BCE3FF] border-b-[6px] border-b-[#89CAFF] flex flex-col min-h-[23rem] lg:min-h-[34rem]", className)}
      >
        {/* langit, matahari, awan, bendera */}
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-b from-[#A8E0FF] via-[#DDF3FF] to-[#FFF4D6]" />
        <Sun />
        {[
          { top: "22%", left: "-4%", w: 104, d: 30, dx: 34 },
          { top: "34%", left: "52%", w: 132, d: 38, dx: -30 },
          { top: "15%", left: "30%", w: 76, d: 26, dx: 22 },
        ].map((c, i) => (
          <motion.svg key={i} viewBox="0 0 120 50" className="absolute" style={{ top: c.top, left: c.left, width: c.w }} animate={{ x: [0, c.dx, 0] }} transition={{ duration: c.d, repeat: Infinity, ease: "easeInOut" }} aria-hidden="true">
            <path d="M20 40 Q4 40 6 28 Q8 18 22 20 Q26 6 44 8 Q58 -2 72 10 Q92 6 96 22 Q114 22 112 34 Q110 42 98 40Z" fill="#fff" opacity={0.94} />
          </motion.svg>
        ))}
        <Bunting />

        {/* bukit */}
        <svg viewBox="0 0 400 120" preserveAspectRatio="none" className="absolute bottom-0 left-0 w-full h-[40%]" aria-hidden="true">
          <path d="M0 62 Q90 14 190 54 T400 34 V120 H0Z" fill="#B6EC8A" />
          <path d="M0 88 Q110 50 220 80 T400 68 V120 H0Z" fill="#8EDB5A" />
          <path d="M0 108 Q120 90 240 104 T400 98 V120 H0Z" fill="#7BCB48" />
        </svg>
        <Flower left="7%" bottom="20%" color="#FFB5A8" delay={0} />
        <Flower left="88%" bottom="23%" color="#E3B6FF" delay={0.8} />
        <Flower left="29%" bottom="9%" color="#FFE27A" delay={1.4} />

        {/* koin melayang */}
        {[
          { left: "9%", top: "44%", d: 3.4 },
          { left: "84%", top: "50%", d: 4.2 },
          { left: "70%", top: "24%", d: 3.8 },
        ].map((c, i) => (
          <motion.div key={i} aria-hidden="true" className="absolute" style={{ left: c.left, top: c.top }} animate={{ y: [0, -12, 0], rotateY: [0, 180, 360] }} transition={{ duration: c.d, repeat: Infinity, delay: i * 0.6, ease: "easeInOut" }}>
            <CozyIcon name="coin_rupiah" size={24} />
          </motion.div>
        ))}

        {/* merek */}
        <div className="relative px-4 sm:px-6 pt-12 sm:pt-16 flex flex-col items-center text-center gap-2">
          <motion.div initial={{ scale: 0.6, opacity: 0, rotate: -6 }} animate={{ scale: 1, opacity: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 260, damping: 14 }} className="rounded-3xl bg-white/90 border-2 border-white px-4 py-2 shadow-[0_4px_0_0_rgba(18,50,77,0.12)]">
            <BukuDompetLogo variant="full" size="md" />
          </motion.div>
          <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#12324D] leading-tight">Jurnal Kas &amp; Petualangan Finansial</h2>
        </div>

        {/* balon ucapan */}
        <div className="relative flex-1 flex items-end justify-center px-4 pt-3 min-h-[4.5rem]">
          <AnimatePresence mode="wait">
            <motion.p
              key={speech}
              role="status"
              initial={{ opacity: 0, y: 10, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.94 }}
              transition={{ type: "spring", stiffness: 300, damping: 20 }}
              className="relative max-w-[17rem] rounded-2xl bg-white border-2 border-[#3D352E] border-b-[4px] px-3.5 py-2 text-xs sm:text-sm font-bold text-[#3D352E] leading-snug text-center"
            >
              {speech}
              <span aria-hidden="true" className="absolute left-1/2 -bottom-[9px] -ml-2 w-4 h-4 rotate-45 bg-white border-r-2 border-b-[3px] border-[#3D352E]" />
            </motion.p>
          </AnimatePresence>
        </div>

        {/* tiga sahabat */}
        <div className="relative flex items-end justify-center px-3 pb-12 sm:pb-14 pt-3">
          <motion.div {...drop(0.35)} className="w-[26%] max-w-[7.5rem] -mr-2 mb-1 z-10">
            <PiggyBankIllustration variant="pipo" pct={70} mood={opening ? "rich" : undefined} label="Pipo si celengan" />
          </motion.div>
          <motion.div {...drop(0.15)} className="w-[42%] max-w-[12.5rem]">
            <CustomizablePetAvatar
              species="chubby_cat"
              stage={5}
              mood={mood}
              equippedAccessories={{ head: "head_flower_crown", face: "face_blush_stickers", neck: "neck_bandana", outfit: "outfit_knit_sweater" }}
              className="w-full h-auto drop-shadow-[0_6px_0_rgba(61,53,46,0.10)]"
            />
          </motion.div>
          <motion.div {...drop(0.5)} className="w-[26%] max-w-[7.5rem] -ml-2 mb-1 z-10">
            <LeatherWalletIllustration variant="dompi" ratio={0.8} open={opening} mood={hasError ? "worried" : undefined} label="Dompi si dompet" />
          </motion.div>
        </div>

        <p className="absolute bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/95 border-2 border-[#C3EFA4] text-[11px] font-display font-extrabold text-[#2E6F00]">
          <CozyIcon name="coin_rupiah" size={16} />
          Versi 5.5 • Tersimpan di Server
        </p>
      </section>
    </MotionConfig>
  );
}

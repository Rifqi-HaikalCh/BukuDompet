"use client";

/**
 * Mode Tutorial (V5.9 → V6.0) untuk semua peran. Kak Lumi memandu langkah demi langkah dengan efek sorot
 * (spotlight): layar digelapkan kecuali bagian yang sedang dijelaskan.
 *  - Putar / Jeda / mundur / maju / Keluar. Keyboard: ← → pindah langkah, Spasi putar/jeda, Esc keluar.
 *  - V6.0: Kak Lumi MEMBACAKAN setiap langkah dalam Bahasa Indonesia (suara bisa dimatikan). Saat suara menyala,
 *    putar otomatis menunggu kalimat selesai dibacakan.
 *  - V6.0: `step.before()` dijalankan sebelum langkah tampil (mis. pindah ke tab lain), lalu sorotan diukur ulang.
 *  - V6.0: `mode="alert"` = satu kartu konfirmasi bersorot (dipakai cek nominal janggal) tanpa kontrol putar.
 */
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { GuideCharacter, type BuddyCheer } from "@/components/schoolchild/GuideBuddy";
import { GlyphInline } from "@/components/illustrations/GlyphIcons";
import { soundEffects } from "@/lib/sound-effects";
import { isLumiSpeaking, speakLumi, stopLumi, useLumiVoice } from "@/lib/lumi-voice";
import { cn } from "@/lib/utils";

export interface TourStep {
  /** Selector CSS bagian yang disorot, mis. `[data-tour="kas-menu"]` atau `#perlu-tindakan`. Kosong = di tengah layar. */
  target?: string;
  title: string;
  text: string;
  mood?: BuddyCheer;
  /** Tombol aksi khusus pada langkah ini (mis. "Buat Dompet Sekarang"). */
  action?: { label: string; onClick: () => void };
  /** Dijalankan saat langkah ini mulai (mis. membuka tab / kartu yang akan disorot). */
  before?: () => void;
}

const AUTO_MS = 6500;
const PAD = 10;

type Rect = { x: number; y: number; w: number; h: number };

function measure(sel: string | undefined): Rect | null {
  if (!sel || typeof document === "undefined") return null;
  const el = document.querySelector(sel);
  if (!el) return null;
  const r = el.getBoundingClientRect();
  if (r.width === 0 && r.height === 0) return null;
  return { x: r.left - PAD, y: r.top - PAD, w: r.width + PAD * 2, h: r.height + PAD * 2 };
}

/** Perkiraan lama Kak Lumi membacakan satu langkah (ms). */
const readMs = (s: TourStep) => Math.max(AUTO_MS, (s.title.length + s.text.length) * 72 + 2500);
/** Judul diucapkan sebagai seruan tanpa nomor urut ("2. Menu pemantauan" → "Menu pemantauan!"). */
const spokenTitle = (t: string) => t.replace(/^\d+\.\s*/, "").replace(/[.!?]*$/, "!");

/** Lingkaran-lingkaran kecil yang beterbangan di sekitar Kak Lumi agar layar tutorial terasa hidup. */
function Sparkles() {
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0">
      {[0, 1, 2, 3].map((i) => (
        <motion.span
          key={i}
          className="absolute w-2 h-2 rounded-full"
          style={{ background: ["#FFC800", "#38B6FF", "#FF9EB5", "#58CC02"][i], left: `${10 + i * 22}%`, top: i % 2 ? "8%" : "78%" }}
          animate={{ y: [0, -8, 0], opacity: [0.3, 1, 0.3], scale: [0.8, 1.2, 0.8] }}
          transition={{ duration: 1.8 + i * 0.3, repeat: Infinity, delay: i * 0.25 }}
        />
      ))}
    </span>
  );
}

/** Gelombang suara kecil di samping Kak Lumi saat ia sedang bicara. */
function VoiceWaves({ on }: { on: boolean }) {
  if (!on) return null;
  return (
    <span aria-hidden className="pointer-events-none absolute -right-1 top-1 flex items-end gap-[2px]">
      {[0, 1, 2].map((k) => (
        <motion.span key={k} className="w-[3px] rounded-full bg-[#38B6FF]" animate={{ height: [4, 12, 5, 10, 4] }} transition={{ duration: 0.9, repeat: Infinity, delay: k * 0.15 }} />
      ))}
    </span>
  );
}

function SpeakerIcon({ on }: { on: boolean }) {
  return (
    <svg viewBox="0 0 20 20" className="w-4 h-4" aria-hidden>
      <path d="M3 8h3l4-3.5v11L6 12H3z" fill="currentColor" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
      {on ? (
        <>
          <path d="M13 7.5a3.5 3.5 0 0 1 0 5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M15.2 5.3a6.6 6.6 0 0 1 0 9.4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </>
      ) : (
        <path d="M13 7.5l4.5 5M17.5 7.5 13 12.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      )}
    </svg>
  );
}

export function TutorialTour({
  open,
  steps: allSteps,
  title = "Mode Tutorial",
  finishLabel = "Paham!",
  exitLabel = "Keluar",
  mode = "tour",
  onExit,
  onFinish,
}: {
  open: boolean;
  steps: TourStep[];
  title?: string;
  finishLabel?: string;
  /** Teks tombol keluar (mode "alert": mis. "Perbaiki"). */
  exitLabel?: string;
  /** "tour" = tutorial berlangkah; "alert" = satu kartu konfirmasi bersorot. */
  mode?: "tour" | "alert";
  /** Ditutup sebelum selesai (tombol Keluar / Esc). */
  onExit: () => void;
  /** Tombol terakhir ditekan. */
  onFinish: () => void;
}) {
  const alert = mode === "alert";
  const [i, setI] = useState(0);
  // Langkah yang bagiannya tidak sedang tampil (mis. fitur khusus peran lain) dilewati, kecuali langkah yang
  // menyiapkan bagiannya sendiri lewat `before`.
  const [steps, setSteps] = useState<TourStep[]>(allSteps);
  const [playing, setPlaying] = useState(!alert);
  const [speaking, setSpeaking] = useState(false);
  const [rect, setRect] = useState<Rect | null>(null);
  const [vp, setVp] = useState({ w: 1024, h: 768 });
  const [mounted, setMounted] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const voice = useLumiVoice();
  const step = steps[Math.min(i, steps.length - 1)];
  const last = i >= steps.length - 1;
  const stepMs = step ? (voice.enabled ? readMs(step) : AUTO_MS) : AUTO_MS;

  useEffect(() => setMounted(true), []);
  useEffect(() => {
    if (open) {
      setSteps(allSteps.filter((s) => !s.target || s.before || document.querySelector(s.target)));
      setI(0);
      setPlaying(!alert);
    } else {
      stopLumi();
      setSpeaking(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  useEffect(() => () => stopLumi(), []);

  // Siapkan bagian (before), gulir ke bagian yang disorot, lalu ukur posisinya (ulang saat layar digulir / diubah ukurannya).
  useLayoutEffect(() => {
    if (!open || !step) return;
    step.before?.();
    const scroll = () => {
      const el = step.target ? document.querySelector(step.target) : null;
      if (el) el.scrollIntoView({ block: "center", behavior: "smooth" });
    };
    const update = () => {
      setVp({ w: window.innerWidth, h: window.innerHeight });
      setRect(measure(step.target));
    };
    const t0 = window.setTimeout(scroll, step.before ? 320 : 0);
    update();
    const t1 = window.setTimeout(update, 350);
    const t2 = window.setTimeout(update, 800);
    const t3 = window.setTimeout(update, 1300);
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    return () => {
      [t0, t1, t2, t3].forEach((t) => window.clearTimeout(t));
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
    };
  }, [open, step]);

  const go = useCallback(
    (d: number) => {
      setI((cur) => {
        const n = Math.max(0, Math.min(steps.length - 1, cur + d));
        if (n !== cur) soundEffects.tactileClick();
        return n;
      });
    },
    [steps.length]
  );

  // Suara Kak Lumi: bacakan langkah yang sedang tampil. Saat diputar, langkah berikutnya menunggu kalimat selesai.
  useEffect(() => {
    if (!open || !step || !voice.enabled || (!playing && !alert)) {
      stopLumi();
      setSpeaking(false);
      return;
    }
    setSpeaking(true);
    const stop = speakLumi(`${spokenTitle(step.title)} ${step.text}`, () => {
      setSpeaking(false);
      if (playing && !last && !alert) {
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => go(1), 600);
      }
    });
    return () => {
      stop();
      setSpeaking(false);
    };
  }, [open, step, voice.enabled, playing, last, alert, go]);

  // Putar otomatis: maju sendiri (cadangan bila suara mati / gagal), berhenti di langkah terakhir.
  useEffect(() => {
    window.clearTimeout(timer.current);
    if (!open || !playing || last || alert) return;
    // Dengan suara: jangan pernah memotong Kak Lumi; selama masih bicara, tunggu lagi.
    const tick = () => {
      if (voice.enabled && isLumiSpeaking()) timer.current = window.setTimeout(tick, 600);
      else go(1);
    };
    timer.current = window.setTimeout(tick, voice.enabled ? stepMs + 1500 : stepMs);
    return () => window.clearTimeout(timer.current);
  }, [open, playing, i, last, go, alert, voice.enabled, stepMs]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onExit();
      else if (alert) return;
      else if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
      else if (e.key === " " && (e.target as HTMLElement | null)?.tagName !== "BUTTON") {
        e.preventDefault();
        setPlaying((p) => !p);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, go, onExit, alert]);

  // Kartu penjelasan: di bawah sorotan bila muat, kalau tidak di atasnya; tanpa sorotan di tengah layar.
  const card = useMemo(() => {
    const w = Math.min(380, vp.w - 24);
    if (!rect) return { left: (vp.w - w) / 2, top: Math.max(16, vp.h / 2 - 150), w, below: true };
    const left = Math.max(12, Math.min(vp.w - w - 12, rect.x + rect.w / 2 - w / 2));
    const spaceBelow = vp.h - (rect.y + rect.h);
    if (spaceBelow > 250) return { left, top: rect.y + rect.h + 12, w, below: true };
    if (rect.y > 250) return { left, top: Math.max(12, rect.y - 12 - 236), w, below: false };
    return { left, top: Math.max(12, vp.h - 250), w, below: true };
  }, [rect, vp]);

  if (!mounted || !step) return null;
  const talking = speaking || (playing && !voice.enabled);

  return createPortal(
    <MotionConfig reducedMotion="user">
      <AnimatePresence>
        {open && (
          <motion.div key="tour" className="fixed inset-0 z-[300]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role={alert ? "alertdialog" : "dialog"} aria-modal="true" aria-label={title}>
            {/* Lapisan gelap dengan lubang sorotan */}
            <svg className="absolute inset-0 w-full h-full" aria-hidden>
              <defs>
                <mask id="tour-hole">
                  <rect width="100%" height="100%" fill="white" />
                  {rect && (
                    <motion.rect
                      initial={false}
                      animate={{ x: rect.x, y: rect.y, width: rect.w, height: rect.h }}
                      transition={{ type: "spring", stiffness: 260, damping: 30 }}
                      rx="22"
                      fill="black"
                    />
                  )}
                </mask>
              </defs>
              <rect width="100%" height="100%" fill="rgba(35,28,22,0.72)" mask="url(#tour-hole)" />
              {rect && (
                <motion.rect
                  initial={false}
                  animate={{ x: rect.x, y: rect.y, width: rect.w, height: rect.h, opacity: [0.5, 1, 0.5] }}
                  transition={{ type: "spring", stiffness: 260, damping: 30, opacity: { type: "tween", duration: 1.6, repeat: Infinity } }}
                  rx="22"
                  fill="none"
                  stroke={alert ? "#FF4B4B" : "#FFC800"}
                  strokeWidth="4"
                  strokeDasharray="10 8"
                />
              )}
            </svg>
            {/* Klik di luar tidak menutup: cegah salah ketuk. */}
            <div className="absolute inset-0" onClick={(e) => e.stopPropagation()} />

            <motion.div
              key={i}
              initial={{ opacity: 0, y: card.below ? 14 : -14, scale: 0.96 }}
              animate={alert ? { opacity: 1, y: 0, scale: 1, x: [0, -6, 6, -3, 0] } : { opacity: 1, y: 0, scale: 1 }}
              transition={alert ? { type: "spring", stiffness: 320, damping: 26, x: { type: "tween", duration: 0.45, delay: 0.15 } } : { type: "spring", stiffness: 320, damping: 26 }}
              className={cn(
                "absolute rounded-3xl bg-[#FFFDF9] border-2 border-b-[6px] shadow-2xl p-3.5",
                alert ? "border-[#FFCDC6] border-b-[#FF8B7B]" : "border-[#E6DFD2] border-b-[#D4C9B4]"
              )}
              style={{ left: card.left, top: card.top, width: card.w }}
            >
              <div className="flex items-start gap-3">
                <div className="relative w-16 h-16 shrink-0">
                  <Sparkles />
                  <GuideCharacter expr={step.mood ?? "idle"} talking={talking} moveKey={i} className="w-full h-full" />
                  <VoiceWaves on={speaking} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className={cn("text-[10px] font-display font-extrabold uppercase tracking-wider", alert ? "text-[#C83E2B]" : "text-[#7A6E65]")}>
                    {title}
                    {!alert && ` • ${i + 1}/${steps.length}`}
                  </p>
                  <h3 className="font-display text-base font-extrabold text-[#3D352E] leading-snug">{step.title}</h3>
                  <p className="mt-1 text-xs font-bold text-[#5E544B] leading-relaxed">{step.text}</p>
                </div>
                <div className="shrink-0 -mr-1 -mt-1 flex flex-col items-center gap-1">
                  <button type="button" onClick={onExit} aria-label={alert ? exitLabel : "Keluar dari tutorial"} className="p-1.5 rounded-xl text-[#7A6E65] hover:bg-[#F7F3EB] cursor-pointer">
                    <GlyphInline name="close" className="w-4 h-4" />
                  </button>
                  {voice.supported && (
                    <button
                      type="button"
                      onClick={() => voice.setEnabled(!voice.enabled)}
                      aria-pressed={voice.enabled}
                      aria-label={voice.enabled ? "Matikan suara Kak Lumi" : "Nyalakan suara Kak Lumi"}
                      title={voice.enabled ? "Suara menyala" : "Suara mati"}
                      className={cn("p-1.5 rounded-xl cursor-pointer", voice.enabled ? "text-[#1E88E5] bg-[#EEF8FF]" : "text-[#A39A90] hover:bg-[#F7F3EB]")}
                    >
                      <SpeakerIcon on={voice.enabled} />
                    </button>
                  )}
                </div>
              </div>

              {step.action && (
                <button
                  type="button"
                  onClick={() => {
                    soundEffects.tactileClick();
                    step.action!.onClick();
                  }}
                  className="mt-3 w-full py-2 rounded-2xl bg-[#58CC02] border-b-[4px] border-b-[#46A302] text-white font-display text-sm font-extrabold cursor-pointer active:translate-y-[2px] active:border-b-[2px]"
                >
                  {step.action.label}
                </button>
              )}

              {alert ? (
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={onExit}
                    className="h-10 px-3 rounded-xl bg-white border-2 border-[#E6DFD2] border-b-[4px] font-display text-sm font-extrabold text-[#3D352E] cursor-pointer active:translate-y-[2px] active:border-b-[2px]"
                  >
                    {exitLabel}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundEffects.tactileClick();
                      onFinish();
                    }}
                    className="h-10 px-3 rounded-xl bg-[#FFC800] border-b-[4px] border-b-[#E0A800] font-display text-sm font-extrabold text-[#4A3500] cursor-pointer active:translate-y-[2px] active:border-b-[2px]"
                  >
                    {finishLabel}
                  </button>
                </div>
              ) : (
                <>
                  {/* Garis waktu putar otomatis */}
                  <div className="mt-3 flex gap-1" aria-hidden>
                    {steps.map((_, k) => (
                      <span key={k} className="flex-1 h-1.5 rounded-full bg-[#EFE8DA] overflow-hidden">
                        {k < i ? (
                          <span className="block h-full w-full bg-[#FFC800]" />
                        ) : k === i ? (
                          <motion.span
                            key={`${i}-${playing}`}
                            className="block h-full bg-[#FFC800]"
                            initial={{ width: playing && !last ? "0%" : "100%" }}
                            animate={{ width: "100%" }}
                            transition={{ duration: playing && !last ? stepMs / 1000 : 0, ease: "linear" }}
                          />
                        ) : null}
                      </span>
                    ))}
                  </div>

                  <div className="mt-3 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => go(-1)}
                      disabled={i === 0}
                      aria-label="Langkah sebelumnya"
                      className="w-9 h-9 rounded-xl bg-white border-2 border-[#E6DFD2] grid place-items-center cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <GlyphInline name="chevron_left" className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        soundEffects.tactileClick();
                        setPlaying((p) => !p);
                      }}
                      aria-pressed={playing}
                      aria-label={playing ? "Jeda tutorial" : "Putar tutorial"}
                      className={cn(
                        "h-9 px-3 rounded-xl border-2 flex items-center gap-1.5 font-display text-xs font-extrabold cursor-pointer",
                        playing ? "bg-[#EEF8FF] border-[#89CAFF] text-[#1B4F7A]" : "bg-[#FFFBEB] border-[#FDE08D] text-[#8A6A00]"
                      )}
                    >
                      {playing ? (
                        <svg viewBox="0 0 16 16" className="w-3.5 h-3.5" aria-hidden>
                          <rect x="3" y="2" width="3.5" height="12" rx="1" fill="currentColor" />
                          <rect x="9.5" y="2" width="3.5" height="12" rx="1" fill="currentColor" />
                        </svg>
                      ) : (
                        <svg viewBox="0 0 16 16" className="w-3.5 h-3.5" aria-hidden>
                          <path d="M4 2.5v11l9-5.5z" fill="currentColor" />
                        </svg>
                      )}
                      {playing ? "Jeda" : "Putar"}
                    </button>
                    <button type="button" onClick={onExit} className="h-9 px-3 rounded-xl text-xs font-display font-extrabold text-[#7A6E65] hover:bg-[#F7F3EB] cursor-pointer">
                      {exitLabel}
                    </button>
                    <span className="flex-1" />
                    {last ? (
                      <button
                        type="button"
                        onClick={() => {
                          soundEffects.coinChime();
                          onFinish();
                        }}
                        className="h-9 px-4 rounded-xl bg-[#FFC800] border-b-[4px] border-b-[#E0A800] font-display text-sm font-extrabold text-[#4A3500] cursor-pointer active:translate-y-[2px] active:border-b-[2px]"
                      >
                        {finishLabel}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => go(1)}
                        className="h-9 px-4 rounded-xl bg-[#38B6FF] border-b-[4px] border-b-[#1E88E5] font-display text-sm font-extrabold text-white cursor-pointer flex items-center gap-1 active:translate-y-[2px] active:border-b-[2px]"
                      >
                        Lanjut <GlyphInline name="chevron_right" className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </MotionConfig>,
    document.body
  );
}

/* ───────────── Status tutorial (per perangkat) ───────────── */

const KEY = (k: string) => `bd-tour:${k}`;
function readFlag(store: "local" | "session", k: string): boolean {
  try {
    return (store === "local" ? window.localStorage : window.sessionStorage).getItem(KEY(k)) === "1";
  } catch {
    return false;
  }
}
function writeFlag(store: "local" | "session", k: string) {
  try {
    (store === "local" ? window.localStorage : window.sessionStorage).setItem(KEY(k), "1");
  } catch {
    /* tanpa penyimpanan: tutorial bisa muncul lagi, tidak apa-apa */
  }
}

/**
 * Mengatur kapan tutorial muncul sendiri.
 * - `eligible`: syarat peran terpenuhi (mis. belum punya dompet).
 * - "Paham" (selesai) disimpan permanen di perangkat ini; "Keluar" hanya untuk sesi ini, jadi tutorial muncul
 *   lagi di kunjungan berikutnya selama syaratnya masih berlaku.
 * - `replay()` membuka tutorial kapan saja dari tombol "Tutorial".
 */
export function useTutorial(key: string, eligible: boolean, delayMs = 700) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!eligible || !key) return;
    if (readFlag("local", key) || readFlag("session", key)) return;
    const t = window.setTimeout(() => setOpen(true), delayMs);
    return () => window.clearTimeout(t);
  }, [eligible, key, delayMs]);
  return {
    open,
    replay: () => setOpen(true),
    exit: () => {
      writeFlag("session", key);
      setOpen(false);
    },
    finish: () => {
      writeFlag("local", key);
      setOpen(false);
    },
  };
}

/** Tombol kecil untuk memutar ulang tutorial. */
export function TutorialButton({ onClick, className }: { onClick: () => void; className?: string }) {
  return (
    <motion.button
      type="button"
      onClick={() => {
        soundEffects.tactileClick();
        onClick();
      }}
      whileHover={{ y: -2 }}
      whileTap={{ scale: 0.95 }}
      className={cn(
        "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border-2 border-[#E6DFD2] border-b-[4px] font-display text-xs font-extrabold text-[#3D352E] cursor-pointer",
        className
      )}
    >
      <motion.span animate={{ rotate: [0, 12, -8, 0] }} transition={{ duration: 2, repeat: Infinity, repeatDelay: 2 }} className="grid place-items-center">
        <GlyphInline name="sparkle" className="w-3.5 h-3.5" />
      </motion.span>
      Tutorial
    </motion.button>
  );
}

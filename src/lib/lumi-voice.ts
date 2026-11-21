"use client";

/**
 * Suara Kak Lumi (V6.0): membacakan tutorial dan peringatan dalam Bahasa Indonesia memakai Web Speech API
 * bawaan peramban (tanpa server, tanpa biaya). Nada dibuat sedikit tinggi supaya terdengar lucu, kecepatan
 * normal supaya pelafalannya tetap jelas. Bila perangkat tidak punya suara Bahasa Indonesia, peramban memakai
 * suara bawaan dengan `lang = "id-ID"`.
 *
 * Pilihan nyala/mati disimpan per perangkat (`bd-lumi-voice`), bawaannya menyala.
 */
import { useEffect, useState } from "react";

const PREF = "bd-lumi-voice";
const EVT = "bd-lumi-voice-change";

export function voiceSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window && typeof window.SpeechSynthesisUtterance !== "undefined";
}

/** Pilih suara Indonesia terbaik: suara perempuan / Google (lebih natural) lebih diutamakan. */
function pickVoice(): SpeechSynthesisVoice | null {
  if (!voiceSupported()) return null;
  const all = window.speechSynthesis.getVoices();
  const id = all.filter((v) => /^(id|in)([-_]|$)/i.test(v.lang));
  if (id.length === 0) return null;
  const score = (v: SpeechSynthesisVoice) => (/gadis|female|wanita|perempuan/i.test(v.name) ? 3 : 0) + (/google|natural|online/i.test(v.name) ? 2 : 0) + (/andika|male|pria/i.test(v.name) ? -2 : 0);
  return [...id].sort((a, b) => score(b) - score(a))[0];
}

export function hasIndonesianVoice(): boolean {
  return Boolean(pickVoice());
}

/** Ubah teks tampilan menjadi teks ucapan yang enak didengar (Rp, persen, simbol). */
export function toSpeech(text: string): string {
  return text
    .replace(/Rp\s?([\d.]+)/g, (_, d: string) => `${d.replace(/\./g, "")} rupiah`)
    .replace(/(\d+)\s?%/g, "$1 persen")
    .replace(/\bvs\b/gi, "dibanding")
    .replace(/[•·→←]/g, ",")
    .replace(/[“”"]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

let current: SpeechSynthesisUtterance | null = null;

export function stopLumi() {
  if (!voiceSupported()) return;
  current = null;
  window.speechSynthesis.cancel();
}

/**
 * Bacakan `text`. `onEnd` dipanggil sekali saat selesai (tidak dipanggil bila dihentikan / diganti kalimat lain).
 * Mengembalikan fungsi untuk menghentikannya.
 */
export function speakLumi(text: string, onEnd?: () => void): () => void {
  if (!voiceSupported() || !text.trim()) return () => {};
  const synth = window.speechSynthesis;
  synth.cancel();
  const u = new window.SpeechSynthesisUtterance(toSpeech(text));
  u.lang = "id-ID";
  const v = pickVoice();
  if (v) u.voice = v;
  u.pitch = 1.55; // lucu, seperti kakak yang ceria
  u.rate = 1.0; // tetap jelas
  u.volume = 1;
  current = u;
  u.onend = () => {
    if (current === u) {
      current = null;
      onEnd?.();
    }
  };
  u.onerror = () => {
    if (current === u) current = null;
  };
  // Chrome kadang belum memuat daftar suara di panggilan pertama: tunda sedikit agar suara Indonesia terpilih.
  if (synth.getVoices().length === 0) {
    window.setTimeout(() => {
      if (current !== u) return;
      const late = pickVoice();
      if (late) u.voice = late;
      synth.speak(u);
    }, 250);
  } else {
    synth.speak(u);
  }
  return () => {
    if (current === u) stopLumi();
  };
}

function readPref(): boolean {
  try {
    return window.localStorage.getItem(PREF) !== "0";
  } catch {
    return true;
  }
}

/** Status suara Kak Lumi (nyala/mati) yang sama di seluruh aplikasi. */
export function useLumiVoice() {
  const [enabled, setEnabledState] = useState(true);
  const [supported, setSupported] = useState(false);
  useEffect(() => {
    setSupported(voiceSupported());
    setEnabledState(readPref());
    const sync = () => setEnabledState(readPref());
    window.addEventListener(EVT, sync);
    if (voiceSupported()) window.speechSynthesis.getVoices(); // memicu pemuatan daftar suara lebih awal
    return () => window.removeEventListener(EVT, sync);
  }, []);
  const setEnabled = (on: boolean) => {
    try {
      window.localStorage.setItem(PREF, on ? "1" : "0");
    } catch {
      /* tanpa penyimpanan: hanya untuk sesi ini */
    }
    if (!on) stopLumi();
    setEnabledState(on);
    window.dispatchEvent(new Event(EVT));
  };
  return { enabled: enabled && supported, supported, setEnabled };
}

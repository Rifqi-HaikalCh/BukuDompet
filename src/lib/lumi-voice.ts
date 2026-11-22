"use client";

/**
 * Suara Kak Lumi (V6.0): membacakan tutorial dan peringatan dalam Bahasa Indonesia memakai Web Speech API
 * bawaan peramban (tanpa server, tanpa biaya). V6.1: dibaca per kalimat dengan nada tinggi dan tempo sedikit
 * di atas normal supaya terdengar bersemangat tapi tetap jelas. Bila perangkat tidak punya suara Bahasa Indonesia, peramban memakai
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

/** V6.1: pecah teks per kalimat agar jeda terdengar wajar dan Chrome tidak memotong ucapan yang panjang (~15 detik). */
export function speechChunks(text: string): string[] {
  const clean = toSpeech(text);
  const parts = clean.match(/[^.!?]+[.!?]*/g) ?? [clean];
  const out: string[] = [];
  for (const raw of parts) {
    const p = raw.trim();
    if (!p) continue;
    if (p.length <= 160) {
      out.push(p);
      continue;
    }
    // kalimat sangat panjang: pecah di koma / titik dua
    let buf = "";
    for (const bit of p.split(/(?<=[,:;])\s+/)) {
      if ((buf + " " + bit).trim().length > 160 && buf) {
        out.push(buf.trim());
        buf = bit;
      } else buf = `${buf} ${bit}`;
    }
    if (buf.trim()) out.push(buf.trim());
  }
  return out;
}

/** Penanda ucapan yang sedang berjalan (null = diam). */
let current: object | null = null;

export function isLumiSpeaking(): boolean {
  return current !== null;
}

export function stopLumi() {
  if (!voiceSupported()) return;
  current = null;
  window.speechSynthesis.cancel();
}

/**
 * Bacakan `text` kalimat demi kalimat dengan nada ceria. `onEnd` dipanggil sekali setelah kalimat terakhir selesai
 * (tidak dipanggil bila dihentikan / diganti kalimat lain). Mengembalikan fungsi untuk menghentikannya.
 */
export function speakLumi(text: string, onEnd?: () => void): () => void {
  if (!voiceSupported() || !text.trim()) return () => {};
  const synth = window.speechSynthesis;
  synth.cancel();
  const token = {};
  current = token;
  const chunks = speechChunks(text);
  let idx = 0;
  const sayNext = () => {
    if (current !== token) return;
    if (idx >= chunks.length) {
      current = null;
      onEnd?.();
      return;
    }
    const chunk = chunks[idx];
    const first = idx === 0;
    idx += 1;
    const u = new window.SpeechSynthesisUtterance(chunk);
    u.lang = "id-ID";
    const v = pickVoice();
    if (v) u.voice = v;
    // Bersemangat: nada tinggi (lebih tinggi di kalimat pembuka & seruan), tempo sedikit di atas normal.
    u.pitch = first ? 1.8 : /!$/.test(chunk) ? 1.75 : 1.6;
    u.rate = first ? 1.2 : 1.15;
    u.volume = 1;
    u.onend = () => window.setTimeout(sayNext, 140);
    u.onerror = (e) => {
      if (e.error === "interrupted" || e.error === "canceled") return;
      window.setTimeout(sayNext, 140);
    };
    synth.speak(u);
  };
  // Beri jeda sesudah cancel(): Chrome kadang membuang ucapan yang langsung diantrikan, dan daftar suara
  // kadang belum termuat di panggilan pertama.
  window.setTimeout(sayNext, synth.getVoices().length === 0 ? 250 : 60);
  return () => {
    if (current === token) stopLumi();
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

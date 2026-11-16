"use client";

/**
 * "Mode fokus" (V6): saat anak sedang bermain game atau menulis cerita, elemen melayang yang tidak penting
 * (mis. indikator penyimpanan di pojok kiri bawah) disembunyikan supaya tidak menutupi tombol permainan.
 * Penghitung sederhana di luar React: beberapa komponen boleh menahan fokus bersamaan.
 */
import { useEffect, useSyncExternalStore } from "react";

let holders = 0;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((fn) => fn());

function subscribe(fn: () => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

/** true selama ada komponen yang menahan mode fokus. */
export function useFocusMode(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => holders > 0,
    () => false
  );
}

/** Tahan mode fokus selama `active` bernilai true (dilepas otomatis saat komponen dilepas). */
export function useHoldFocus(active: boolean): void {
  useEffect(() => {
    if (!active) return;
    holders += 1;
    emit();
    return () => {
      holders = Math.max(0, holders - 1);
      emit();
    };
  }, [active]);
}

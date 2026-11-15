import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { CSSProperties } from "react";
import { SPRING } from "./theme";

export const clampOpts = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Smooth eased 0→1 between two frames (no linear). */
export const ease = (frame: number, from: number, to: number, curve = Easing.bezier(0.22, 1, 0.36, 1)) =>
  interpolate(frame, [from, to], [0, 1], { ...clampOpts, easing: curve });

export const easeIO = (frame: number, from: number, to: number) =>
  ease(frame, from, to, Easing.bezier(0.65, 0, 0.35, 1));

/** Idle micro-motion: nothing on screen is ever dead. */
export const breathe = (frame: number, amp = 6, speed = 15, phase = 0) => Math.sin((frame + phase) / speed) * amp;

export type SpringName = keyof typeof SPRING;

/** Spring progress 0→1 starting at `delay`. */
export function useSpring(delay = 0, cfg: SpringName | (typeof SPRING)[SpringName] = "soft") {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const config = typeof cfg === "string" ? SPRING[cfg] : cfg;
  return spring({ frame: frame - delay, fps, config });
}

export interface EnterOpts {
  y?: number;
  scale?: number;
  rotateX?: number;
  rotateY?: number;
  cfg?: SpringName;
  /** frame (local) at which exit starts */
  exitAt?: number;
  exitDur?: number;
}

/**
 * 3-property entrance (opacity + translateY/scale + rotateX/rotateY in 2.5D perspective),
 * optionally with a faster exit. Returns a style + raw progress.
 */
export function useEnter(delay = 0, o: EnterOpts = {}): { style: CSSProperties; p: number } {
  const frame = useCurrentFrame();
  const p = useSpring(delay, o.cfg ?? "soft");
  const { y = 56, scale = 0.86, rotateX = -28, rotateY = 0, exitAt, exitDur = 10 } = o;
  const ex = exitAt !== undefined ? easeIO(frame, exitAt, exitAt + exitDur) : 0;
  const op = interpolate(p, [0, 0.55], [0, 1], clampOpts) * (1 - ex);
  const s = (scale + (1 - scale) * p) * (1 - 0.06 * ex);
  return {
    p,
    style: {
      opacity: op,
      transform: `perspective(1200px) translateY(${(1 - p) * y + ex * -24}px) scale(${s}) rotateX(${(1 - p) * rotateX}deg) rotateY(${(1 - p) * rotateY}deg)`,
      transformOrigin: "50% 60%",
      willChange: "transform, opacity",
    },
  };
}

/** Deterministic pseudo-random (0..1). */
export const rnd = (seed: number) => {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

export const money = (n: number) => "Rp " + Math.round(n).toLocaleString("id-ID");

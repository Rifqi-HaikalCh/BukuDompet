import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { CameraMotionBlur } from "@remotion/motion-blur";
import { H, W } from "./theme";

/** LAYER 1 — drifting gradient mesh (warm radial blobs, no neon AI gradients). */
export const GradientMesh: React.FC<{ base: string; blobs: [string, string, string, string]; speed?: number }> = ({
  base,
  blobs,
  speed = 1,
}) => {
  const f = useCurrentFrame() * speed;
  const pos = (i: number) => ({
    x: 50 + Math.sin(f / 70 + i * 1.7) * 34,
    y: 50 + Math.cos(f / 85 + i * 2.3) * 32,
  });
  const bg = blobs
    .map((c, i) => {
      const p = pos(i);
      return `radial-gradient(circle at ${p.x}% ${p.y}%, ${c} 0%, transparent ${46 + i * 4}%)`;
    })
    .join(", ");
  return <AbsoluteFill style={{ background: `${bg}, ${base}` }} />;
};

/** LAYER 5a — subtle animated film grain. */
export const Grain: React.FC<{ opacity?: number }> = ({ opacity = 0.09 }) => {
  const f = useCurrentFrame();
  const jitter = (Math.floor(f / 2) * 37) % 200;
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='300' height='300'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' seed='${(Math.floor(f / 2) % 9) + 1}'/><feColorMatrix values='0 0 0 0 .24  0 0 0 0 .2  0 0 0 0 .18  0 0 0 .9 0'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>`;
  return (
    <AbsoluteFill
      style={{
        backgroundImage: `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`,
        backgroundPosition: `${jitter}px ${jitter * 0.6}px`,
        opacity,
        mixBlendMode: "multiply",
        pointerEvents: "none",
      }}
    />
  );
};

/** LAYER 5b — vignette. */
export const Vignette: React.FC<{ strength?: number; tint?: string }> = ({ strength = 0.3, tint = "61,53,46" }) => (
  <AbsoluteFill
    style={{
      background: `radial-gradient(ellipse at 50% 48%, rgba(${tint},0) 52%, rgba(${tint},${strength}) 100%)`,
      pointerEvents: "none",
    }}
  />
);

/** LAYER 5 — full post stack incl. subtle warm grade + motion blur wrapper helper. */
export const PostGrade: React.FC<{ cold?: boolean; vignette?: number }> = ({ cold = false, vignette = 0.28 }) => (
  <>
    <AbsoluteFill
      style={{
        background: cold ? "rgba(120,170,215,0.10)" : "rgba(255,196,120,0.07)",
        mixBlendMode: "soft-light",
        pointerEvents: "none",
      }}
    />
    <Vignette strength={vignette} tint={cold ? "40,60,80" : "61,53,46"} />
    <Grain />
  </>
);

/** Design stage: 1920x1080 coordinates scaled to fit any composition (adaptive 16:9 / 9:16). */
export const useStageScale = () => {
  const { width, height } = useVideoConfig();
  const scale = Math.min(width / W, height / H);
  return { scale, vertical: height > width, width, height };
};

export const Stage: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { scale, width, height } = useStageScale();
  return (
    <AbsoluteFill>
      <div
        style={{
          position: "absolute",
          left: (width - W * scale) / 2,
          top: (height - H * scale) / 2,
          width: W,
          height: H,
          transform: `scale(${scale})`,
          transformOrigin: "0 0",
        }}
      >
        {children}
      </div>
    </AbsoluteFill>
  );
};

export interface RigProps {
  /** degrees */
  rx?: number;
  ry?: number;
  rz?: number;
  scale?: number;
  tz?: number;
  x?: number;
  y?: number;
  origin?: string;
  children: React.ReactNode;
}

/** LAYER 3 — virtual 3D camera rig. perspective: 1200px, pan/zoom/tilt. */
export const CameraRig: React.FC<RigProps> = ({
  rx = 0, ry = 0, rz = 0, scale = 1, tz = 0, x = 0, y = 0, origin = "50% 50%", children,
}) => (
  <div style={{ position: "absolute", inset: 0, perspective: 1200, perspectiveOrigin: "50% 50%" }}>
    <div
      style={{
        position: "absolute",
        inset: 0,
        transformStyle: "preserve-3d",
        transformOrigin: origin,
        transform: `translate3d(${x}px, ${y}px, ${tz}px) rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${rz}deg) scale(${scale})`,
      }}
    >
      {children}
    </div>
  </div>
);

/** Camera motion blur on hero layer (only samples the expensive blur when asked). */
export const Blur: React.FC<{ children: React.ReactNode; on?: boolean }> = ({ children, on = true }) =>
  on ? (
    <CameraMotionBlur shutterAngle={140} samples={6}>
      {children}
    </CameraMotionBlur>
  ) : (
    <>{children}</>
  );

/**
 * Adaptive caption slot: in 16:9 it sits at (x,y) of the 1920x1080 canvas; in 9:16 it moves to the
 * free band above the scaled stage so kinetic type stays large and legible.
 */
export const Caption: React.FC<{ x: number; y: number; w: number; vy?: number; children: React.ReactNode }> = ({
  x, y, w, vy = 120, children,
}) => {
  const { vertical, width } = useStageScale();
  if (!vertical) return <div style={{ position: "absolute", left: x, top: y, width: w, zIndex: 50 }}>{children}</div>;
  const s = 0.56;
  return (
    <div style={{ position: "absolute", left: 60, top: vy, width: (width - 120) / s, transform: `scale(${s})`, transformOrigin: "0 0", zIndex: 50 }}>
      {children}
    </div>
  );
};

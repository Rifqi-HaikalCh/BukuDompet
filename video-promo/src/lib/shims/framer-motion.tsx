/**
 * Frame-driven stand-in for framer-motion, used ONLY inside the Remotion bundle (see remotion.config.ts).
 * The app's illustration components animate in real time; Remotion renders frame-by-frame, so here every
 * `motion.*` element evaluates its `animate` keyframes / `transition` deterministically from the current frame.
 */
import { createElement, forwardRef, type ReactNode } from "react";
import { Easing, interpolate, interpolateColors, useCurrentFrame, useVideoConfig } from "remotion";

/* eslint-disable @typescript-eslint/no-explicit-any */
type Dict = Record<string, any>;
export type Transition = Dict;
export type TargetAndTransition = Dict;

const TRANSFORM_KEYS = ["x", "y", "scale", "scaleX", "scaleY", "rotate", "rotateX", "rotateY", "skewX", "skewY"];
const PASS_THROUGH_STYLE_KEYS = new Set(["originX", "originY", "originZ"]);
const STRIP = new Set([
  "animate", "initial", "exit", "transition", "variants", "whileHover", "whileTap", "whileFocus", "whileInView",
  "whileDrag", "layout", "layoutId", "drag", "dragConstraints", "onAnimationComplete", "onAnimationStart",
  "viewport", "custom", "inherit", "onHoverStart", "onHoverEnd", "onTap", "transformTemplate",
]);

const easeFn = (e: any): ((t: number) => number) => {
  if (Array.isArray(e) && e.length === 4 && typeof e[0] === "number") return Easing.bezier(e[0], e[1], e[2], e[3]);
  switch (e) {
    case "linear": return (t) => t;
    case "easeIn": return Easing.in(Easing.quad);
    case "easeOut": return Easing.out(Easing.quad);
    case "circIn": return Easing.in(Easing.circle);
    case "circOut": return Easing.out(Easing.circle);
    case "backOut": return Easing.out(Easing.back(1.7));
    case "anticipate": return Easing.inOut(Easing.back(1.4));
    default: return Easing.inOut(Easing.quad);
  }
};

const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

function sample(from: any, kf: any, tr: Dict, t: number): any {
  const frames: any[] = Array.isArray(kf) ? kf.filter((v) => v !== null) : from !== undefined ? [from, kf] : [kf];
  if (frames.length === 1) return frames[0];
  const isSpring = tr.type === "spring";
  const dur: number = isSpring ? (tr.duration ?? 0.7) : (tr.duration ?? (frames.length > 2 ? 0.8 : 0.3));
  const delay: number = tr.delay ?? 0;
  const repeat: number = tr.repeat ?? 0;
  const repeatType: string = tr.repeatType ?? "loop";
  const repeatDelay: number = tr.repeatDelay ?? 0;
  const local = t - delay;
  if (local <= 0) return frames[0];
  const cycle = dur + repeatDelay;
  const n = Math.floor(local / cycle);
  if (repeat !== Infinity && n > repeat) {
    const reversed = (repeatType === "reverse" || repeatType === "mirror") && repeat % 2 === 1;
    return frames[reversed ? 0 : frames.length - 1];
  }
  let p = Math.min(1, (local - n * cycle) / dur);
  if ((repeatType === "reverse" || repeatType === "mirror") && n % 2 === 1) p = 1 - p;
  const times: number[] =
    tr.times && tr.times.length === frames.length ? tr.times : frames.map((_, i) => i / (frames.length - 1));
  const ease = easeFn(Array.isArray(tr.ease) && typeof tr.ease[0] !== "number" ? tr.ease[0] : tr.ease);
  const ep = frames.length === 2 ? ease(p) : p;
  if (frames.every(isNum)) {
    return interpolate(ep, times, frames as number[], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: frames.length > 2 ? ease : undefined,
    });
  }
  if (frames.every((f) => typeof f === "string" && /^#|^rgb/.test(f))) {
    return interpolateColors(ep, times, frames as string[]);
  }
  return frames[Math.min(frames.length - 1, Math.floor(ep * frames.length))];
}

function resolveProps(props: Dict, t: number): { style: Dict; attrs: Dict } {
  const style: Dict = {};
  const attrs: Dict = {};
  const base: Dict = props.initial && typeof props.initial === "object" ? { ...props.initial } : {};
  const anim: Dict = props.animate && typeof props.animate === "object" ? props.animate : {};
  const tr: Dict = props.transition ?? {};
  const out: Dict = { ...base };
  for (const k of Object.keys(anim)) {
    if (k === "transition") continue;
    const perKey = tr[k] && typeof tr[k] === "object" ? { ...tr, ...tr[k] } : tr;
    out[k] = sample(base[k], anim[k], { ...(anim.transition ?? {}), ...perKey }, t);
  }
  const userStyle: Dict = props.style ?? {};
  const tf: Dict = {};
  for (const k of TRANSFORM_KEYS) if (userStyle[k] !== undefined) tf[k] = userStyle[k];
  for (const k of Object.keys(out)) {
    const v = out[k];
    if (v === undefined || v === null) continue;
    if (TRANSFORM_KEYS.includes(k)) tf[k] = v;
    else if (k === "opacity") style.opacity = v;
    else if (k === "pathLength") {
      attrs.pathLength = 1;
      style.strokeDasharray = "1 1";
      style.strokeDashoffset = 1 - Number(v);
    } else if (k === "transition" || k === "transitionEnd") continue;
    else attrs[k] = v;
  }
  const parts: string[] = [];
  const px = (v: any) => (typeof v === "number" ? `${v}px` : v);
  const deg = (v: any) => (typeof v === "number" ? `${v}deg` : v);
  if (tf.x !== undefined || tf.y !== undefined) parts.push(`translate(${px(tf.x ?? 0)}, ${px(tf.y ?? 0)})`);
  if (tf.scale !== undefined) parts.push(`scale(${tf.scale})`);
  if (tf.scaleX !== undefined) parts.push(`scaleX(${tf.scaleX})`);
  if (tf.scaleY !== undefined) parts.push(`scaleY(${tf.scaleY})`);
  if (tf.rotate !== undefined) parts.push(`rotate(${deg(tf.rotate)})`);
  if (tf.rotateX !== undefined) parts.push(`rotateX(${deg(tf.rotateX)})`);
  if (tf.rotateY !== undefined) parts.push(`rotateY(${deg(tf.rotateY)})`);
  if (tf.skewX !== undefined) parts.push(`skewX(${deg(tf.skewX)})`);
  if (tf.skewY !== undefined) parts.push(`skewY(${deg(tf.skewY)})`);

  for (const k of Object.keys(userStyle)) {
    if (TRANSFORM_KEYS.includes(k) || PASS_THROUGH_STYLE_KEYS.has(k)) continue;
    if (style[k] === undefined) style[k] = userStyle[k];
  }
  if (userStyle.originX !== undefined || userStyle.originY !== undefined) {
    style.transformOrigin = `${(userStyle.originX ?? 0.5) * 100}% ${(userStyle.originY ?? 0.5) * 100}%`;
  }
  if (parts.length) style.transform = parts.join(" ");
  return { style, attrs };
}

const cache = new Map<string, any>();
function makeMotion(tag: string) {
  const C = forwardRef<any, Dict>(function MotionEl(props, ref) {
    const frame = useCurrentFrame();
    const { fps } = useVideoConfig();
    const { style, attrs } = resolveProps(props, frame / fps);
    const rest: Dict = {};
    for (const k of Object.keys(props)) if (!STRIP.has(k) && k !== "style" && k !== "children") rest[k] = props[k];
    return createElement(tag, { ...rest, ...attrs, style, ref }, props.children);
  });
  C.displayName = `motion.${tag}`;
  return C;
}

export const motion: Record<string, any> = new Proxy(
  {},
  {
    get(_t, tag: string) {
      if (!cache.has(tag)) cache.set(tag, makeMotion(tag));
      return cache.get(tag);
    },
  },
);

export function MotionConfig({ children }: { children?: ReactNode; reducedMotion?: string; transition?: Dict }) {
  return <>{children}</>;
}
export function AnimatePresence({ children }: { children?: ReactNode }) {
  return <>{children}</>;
}
export const useReducedMotion = () => false;
export default motion;

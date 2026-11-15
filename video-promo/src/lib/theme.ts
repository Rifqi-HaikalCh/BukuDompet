import { loadFont as loadFredoka } from "@remotion/google-fonts/Fredoka";
import { loadFont as loadNunito } from "@remotion/google-fonts/Nunito";
import { loadFont as loadMono } from "@remotion/google-fonts/JetBrainsMono";

const fredoka = loadFredoka("normal", { weights: ["600", "700"] });
const nunito = loadNunito("normal", { weights: ["600", "700", "800"] });
const mono = loadMono("normal", { weights: ["600", "700"] });

export const FONT = {
  display: `${fredoka.fontFamily}, system-ui, sans-serif`,
  body: `${nunito.fontFamily}, system-ui, sans-serif`,
  mono: `${mono.fontFamily}, ui-monospace, monospace`,
};

/** Cozy Anti-Slop palette (agentKit/01-DESIGN-SYSTEM-ANTI-SLOP.md + globals.css). */
export const C = {
  oat: "#FFFDF9",
  vanilla: "#F6F0E4",
  white: "#FFFFFF",
  ink: "#3D352E",
  mocha: "#7A6E65",
  lipWarm: "#E2D9C8",
  matcha: "#58CC02", matchaLip: "#46A302", matchaSoft: "#E5F9D7",
  sky: "#38B6FF", skyLip: "#1E88E5", skySoft: "#E0F4FF",
  honey: "#FFC800", honeyLip: "#E5A400", honeySoft: "#FFF7D6",
  peach: "#FF8B7B", peachLip: "#E06353", peachSoft: "#FFE8E5",
  berry: "#FF4B4B", berryLip: "#EA2B2B", berrySoft: "#FFDEDE",
  taro: "#CE82FF", taroLip: "#A552DB", taroSoft: "#F5E6FF",
  // cold (streak padam) ambience
  ice: "#EBF3F9", iceDeep: "#C9DCEA", iceInk: "#4A5F70",
} as const;

/** Spring presets (calibrated, never linear). */
export const SPRING = {
  soft: { damping: 18, stiffness: 110, mass: 0.9 },
  snappy: { damping: 15, stiffness: 190, mass: 0.7 },
  bounce: { damping: 9, stiffness: 150, mass: 0.8 },
  heavy: { damping: 22, stiffness: 90, mass: 1.3 },
} as const;

export const W = 1920;
export const H = 1080;
export const FPS = 30;
export const TOTAL = 1920;

/** Spec scene boundaries (frames). */
export const SCENES = [
  { from: 0, len: 180 },
  { from: 180, len: 210 },
  { from: 390, len: 330 },
  { from: 720, len: 240 },
  { from: 960, len: 270 },
  { from: 1230, len: 240 },
  { from: 1470, len: 270 },
  { from: 1740, len: 180 },
] as const;

// Synthesises a warm, cozy marimba-style BGM (45s) as WAV — deterministic, no external services.
// Cold/minor feel for the mystery intro (0–6s), then warm major progression, ending on a bright C chord.
import { writeFileSync, mkdirSync } from "node:fs";

const SR = 44100;
const DUR = 66;
const out = new Float32Array(SR * DUR);
const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);

function note(t0, freq, dur, amp, kind = "marimba") {
  const s0 = Math.floor(t0 * SR);
  const n = Math.floor(dur * SR);
  for (let i = 0; i < n && s0 + i < out.length; i++) {
    const t = i / SR;
    let env;
    let v;
    if (kind === "marimba") {
      env = Math.exp(-t * 5.5) * Math.min(1, t * 300);
      v = Math.sin(2 * Math.PI * freq * t) + 0.35 * Math.sin(2 * Math.PI * freq * 4 * t) * Math.exp(-t * 14) + 0.12 * Math.sin(2 * Math.PI * freq * 9.2 * t) * Math.exp(-t * 30);
    } else if (kind === "pad") {
      env = Math.min(1, t * 2.5) * Math.min(1, (dur - t) * 2.5);
      v = Math.sin(2 * Math.PI * freq * t) * 0.6 + Math.sin(2 * Math.PI * freq * 1.003 * t) * 0.4 + 0.15 * Math.sin(2 * Math.PI * freq * 2 * t);
    } else {
      env = Math.exp(-t * 3.2) * Math.min(1, t * 200);
      v = Math.sin(2 * Math.PI * freq * t) + 0.2 * Math.sin(2 * Math.PI * freq * 2 * t);
    }
    out[s0 + i] += v * env * amp;
  }
}

// chord roots (midi) + quality; each chord lasts one "bar" of 2.4s (100 BPM, 4 beats)
const BAR = 2.4;
const CH = {
  Am: [57, 60, 64], F: [53, 57, 60], C: [48, 52, 55], G: [55, 59, 62], Em: [52, 55, 59],
};
const prog = ["Am", "Em", "Am", "F", "C", "G", "Am", "F", "C", "G", "F", "C", "G", "Am", "F", "C", "G", "C", "F", "G", "Am", "F", "C", "G", "F", "C", "G", "C"];
prog.forEach((name, b) => {
  const t = b * BAR;
  if (t >= DUR - 1) return;
  const cold = b < 3;
  const [r, th, fi] = CH[name];
  const pad = cold ? 0.05 : 0.07;
  [r, th, fi].forEach((m) => note(t, midi(m + 12), BAR + 0.4, pad, "pad"));
  note(t, midi(r - 12), BAR, cold ? 0.14 : 0.2, "bass");
  const arp = [r + 12, th + 12, fi + 12, r + 24, fi + 12, th + 12, r + 24, fi + 12];
  arp.forEach((m, i) => {
    const tt = t + (i * BAR) / 8;
    const amp = (cold ? 0.07 : 0.115) * (i % 4 === 0 ? 1.15 : 0.85);
    note(tt, midi(m), 0.9, amp, "marimba");
  });
  // sparkle on upbeats once warm
  if (!cold && b % 2 === 0) note(t + BAR * 0.75, midi(r + 36), 0.7, 0.04, "marimba");
});

// master fade in/out + soft limiter
let peak = 0;
for (let i = 0; i < out.length; i++) {
  const t = i / SR;
  const g = Math.min(1, t / 1.2) * Math.min(1, (DUR - t) / 2.5);
  out[i] = Math.tanh(out[i] * 1.4) * g;
  peak = Math.max(peak, Math.abs(out[i]));
}
const norm = 0.85 / peak;

const buf = Buffer.alloc(44 + out.length * 2);
buf.write("RIFF", 0); buf.writeUInt32LE(36 + out.length * 2, 4); buf.write("WAVE", 8);
buf.write("fmt ", 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34);
buf.write("data", 36); buf.writeUInt32LE(out.length * 2, 40);
for (let i = 0; i < out.length; i++) buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, out[i] * norm)) * 32767), 44 + i * 2);
mkdirSync(new URL("../public/audio/", import.meta.url), { recursive: true });
writeFileSync(new URL("../public/audio/cozy-bgm.wav", import.meta.url), buf);
console.log("cozy-bgm.wav written", (buf.length / 1e6).toFixed(1), "MB");

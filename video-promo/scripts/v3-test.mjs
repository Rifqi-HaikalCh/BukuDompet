// Quick probe: does eleven_v3 work on this plan, and how intelligible is the Indonesian take (TTS -> STT WER)?
import { writeFileSync, mkdirSync } from "node:fs";
const KEY = process.env.ELEVENLABS_API_KEY;
const TEXT = "[excited] Untuk anak sekolah, ada Arcade yang seru! Main kuis uang dan logika, lalu kumpulkan poin dan medali!";
const PLAIN = TEXT.replace(/\[[^\]]+\]\s*/g, "");
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9\s-]/g, "").split(/\s+/).filter(Boolean);
const wer = (r0, h0) => { const r = norm(r0), h = norm(h0); const d = Array.from({ length: r.length + 1 }, (_, i) => [i, ...Array(h.length).fill(0)]); for (let j = 0; j <= h.length; j++) d[0][j] = j; for (let i = 1; i <= r.length; i++) for (let j = 1; j <= h.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (r[i - 1] === h[j - 1] ? 0 : 1)); return d[r.length][h.length] / r.length; };
mkdirSync(new URL("../out/voice-test/", import.meta.url), { recursive: true });
for (const [name, voice] of [["Bella", "hpp4J3VqNfWAUOO0d1Us"], ["Jessica", "cgSgspJ2msm6clMCkdW9"], ["Laura", "FGY2WhTYpPnrIDTdsKH5"]]) {
  const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice}?output_format=mp3_44100_128`, {
    method: "POST", headers: { "xi-api-key": KEY, "content-type": "application/json" },
    body: JSON.stringify({ text: TEXT, model_id: "eleven_v3", language_code: "id", voice_settings: { stability: 0.0, similarity_boost: 0.8 } }),
  });
  if (!r.ok) { console.log(name, "v3 fail", r.status, (await r.text()).slice(0, 160)); continue; }
  const buf = Buffer.from(await r.arrayBuffer());
  writeFileSync(new URL(`../out/voice-test/${name}-v3.mp3`, import.meta.url), buf);
  const fd = new FormData(); fd.append("model_id", "scribe_v1"); fd.append("language_code", "ind"); fd.append("file", new Blob([buf], { type: "audio/mpeg" }), "a.mp3");
  const s = await (await fetch("https://api.elevenlabs.io/v1/speech-to-text", { method: "POST", headers: { "xi-api-key": KEY }, body: fd })).json();
  console.log(name, "v3 bytes", buf.length, "dur~", (buf.length * 8 / 128000).toFixed(1), "WER", wer(PLAIN, s.text ?? "").toFixed(2), "|", s.text);
}

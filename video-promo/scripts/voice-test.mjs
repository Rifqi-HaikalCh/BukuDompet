// Picks the most intelligible premade voice for Indonesian by round-tripping TTS -> Scribe STT and measuring WER.
import { mkdirSync, writeFileSync } from "node:fs";
const KEY = process.env.ELEVENLABS_API_KEY;
const TEXT = "Rajin mencatat membuat biome-mu tumbuh. Jaga streak harian, dan rawat Mochi serta pet kesayanganmu.";
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9\s-]/g, "").split(/\s+/).filter(Boolean);
const wer = (ref, hyp) => {
  const r = norm(ref), h = norm(hyp);
  const d = Array.from({ length: r.length + 1 }, (_, i) => [i, ...Array(h.length).fill(0)]);
  for (let j = 0; j <= h.length; j++) d[0][j] = j;
  for (let i = 1; i <= r.length; i++) for (let j = 1; j <= h.length; j++)
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (r[i - 1] === h[j - 1] ? 0 : 1));
  return d[r.length][h.length] / r.length;
};
const voices = {
  Sarah: "EXAVITQu4vr4xnSDxMaL", Jessica: "cgSgspJ2msm6clMCkdW9", Matilda: "XrExE9yKIg1WjnnlVkGX", Bella: "hpp4J3VqNfWAUOO0d1Us",
  Laura: "FGY2WhTYpPnrIDTdsKH5", Eric: "cjVigY5qzO86Huf0OWal", Will: "bIHbv24MWmeRgasZH58o", Chris: "iP95p4xoKVk53GoZ742B",
};
const models = [["eleven_turbo_v2_5", "id"], ["eleven_flash_v2_5", "id"], ["eleven_multilingual_v2", undefined]];
mkdirSync(new URL("../out/voice-test/", import.meta.url), { recursive: true });
for (const [name, id] of Object.entries(voices)) {
  for (const [model, lang] of models) {
    try {
      const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${id}?output_format=mp3_44100_128`, {
        method: "POST", headers: { "xi-api-key": KEY, "content-type": "application/json" },
        body: JSON.stringify({ text: TEXT, model_id: model, language_code: lang }),
      });
      if (!r.ok) { console.log(name, model, "TTS fail", r.status, (await r.text()).slice(0, 100)); continue; }
      const buf = Buffer.from(await r.arrayBuffer());
      writeFileSync(new URL(`../out/voice-test/${name}-${model}.mp3`, import.meta.url), buf);
      const fd = new FormData();
      fd.append("model_id", "scribe_v1"); fd.append("language_code", "ind");
      fd.append("file", new Blob([buf], { type: "audio/mpeg" }), "a.mp3");
      const s = await fetch("https://api.elevenlabs.io/v1/speech-to-text", { method: "POST", headers: { "xi-api-key": KEY }, body: fd });
      const j = await s.json();
      if (!s.ok) { console.log(name, model, "STT fail", s.status, JSON.stringify(j).slice(0, 120)); continue; }
      console.log(name, model, "WER", wer(TEXT, j.text).toFixed(2), "|", j.text);
    } catch (e) { console.log(name, model, "err", e.message); }
  }
}

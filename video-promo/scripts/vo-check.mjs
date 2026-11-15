// Round-trips every generated ID/EN voiceover through Scribe STT and reports WER (tags stripped) — catches tags spoken aloud or garbled takes.
import { readFileSync } from "node:fs";
const KEY = process.env.ELEVENLABS_API_KEY;
const vo = JSON.parse(readFileSync(new URL("../src/lib/vo.json", import.meta.url), "utf8"));
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9\s-]/g, "").split(/\s+/).filter(Boolean);
const wer = (r0, h0) => { const r = norm(r0), h = norm(h0); const d = Array.from({ length: r.length + 1 }, (_, i) => [i, ...Array(h.length).fill(0)]); for (let j = 0; j <= h.length; j++) d[0][j] = j; for (let i = 1; i <= r.length; i++) for (let j = 1; j <= h.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (r[i - 1] === h[j - 1] ? 0 : 1)); return d[r.length][h.length] / r.length; };
for (const [lang, code] of [["id", "ind"], ["en", "eng"]]) {
  for (let i = 0; i < vo[lang].length; i++) {
    const buf = readFileSync(new URL(`../public/audio/${lang}/vo-scene${i + 1}.mp3`, import.meta.url));
    const fd = new FormData(); fd.append("model_id", "scribe_v1"); fd.append("language_code", code); fd.append("file", new Blob([buf], { type: "audio/mpeg" }), "a.mp3");
    const j = await (await fetch("https://api.elevenlabs.io/v1/speech-to-text", { method: "POST", headers: { "xi-api-key": KEY }, body: fd })).json();
    const ref = vo[lang][i].replace(/\[[^\]]+\]\s*/g, "");
    console.log(lang, i + 1, "WER", wer(ref, j.text ?? "").toFixed(2), (j.text ?? "").slice(0, 70));
  }
}

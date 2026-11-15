// Generates VO (ID + British EN) + SFX via the ElevenLabs REST API (same service as the ElevenLabs MCP).
// Usage: ELEVENLABS_API_KEY=... node scripts/gen-audio.mjs [vo|sfx|all] [--force]
// Native Indonesian library voices need a paid plan, so ID uses a premade voice with language_code=id (turbo v2.5),
// which forces Indonesian phonetics. Override with ID_VOICE / ID_MODEL env vars (e.g. a paid-tier id-ID voice).
import { writeFile, mkdir, readFile } from "node:fs/promises";
import { existsSync } from "node:fs";

const KEY = process.env.ELEVENLABS_API_KEY;
if (!KEY) throw new Error("ELEVENLABS_API_KEY missing");
const what = process.argv[2] ?? "all";
const force = process.argv.includes("--force");
const OUT = new URL("../public/audio/", import.meta.url);
const vo = JSON.parse(await readFile(new URL("../src/lib/vo.json", import.meta.url), "utf8"));

const VOICE = {
  // eleven_v3 = most expressive model; [audio tags] in the script steer delivery (excited, cheerfully, curious...).
  id: { voice: process.env.ID_VOICE ?? "cgSgspJ2msm6clMCkdW9" /* Jessica — playful, bright */, model: process.env.ID_MODEL ?? "eleven_v3", lang: "id",
    settings: { stability: 0.0, similarity_boost: 0.8 } },
  en: { voice: process.env.EN_VOICE ?? "Xb7hH8MSUJpSbSDYk0k2" /* Alice — British */, model: "eleven_v3", lang: "en",
    settings: { stability: 0.0, similarity_boost: 0.8 } },
};

const SFX = {
  "sfx-mystery-whoosh.mp3": ["Cinematic deep whoosh into a mysterious detective glass chime", 3],
  "sfx-vault-unlock.mp3": ["Tactile mechanical safe vault unlocking with a warm magical chime", 3],
  "sfx-ui-pop-streak.mp3": ["Crisp tactile UI pop followed by a cozy fire ignition sound for streak", 2],
  "sfx-biome-bloom.mp3": ["Magical nature blooming sound with gentle coin sparkles and happy cute pet chirp", 3],
  "sfx-arcade-win.mp3": ["Cozy retro arcade level up fanfare with warm wooden marimba notes", 3],
  "sfx-medal-fanfare.mp3": ["Big joyful celebration: confetti cannon pop, crowd cheering, bright brass fanfare and sparkling chimes", 4],
  "sfx-coin-cascade.mp3": ["Cheerful cascade of gold coins dropping and jingling into a pile with a happy chime", 3],
  "sfx-game-correct.mp3": ["Short bright arcade correct-answer ding with a cute sparkle", 1],
  "sfx-cheer-heart.mp3": ["Soft warm pop with a tiny giggle and sparkle, cute reaction sound", 1.5],
  "sfx-cash-register.mp3": ["Cozy cash register cha-ching with coins", 2],
  "sfx-sparkle-equip.mp3": ["Magical sparkle swoosh as a cute costume is equipped", 2],
  "sfx-chat-pop.mp3": ["Cute soft message pop notification bubble", 1],
};

async function tts(lang, i, text) {
  const dir = new URL(`${lang}/`, OUT);
  await mkdir(dir, { recursive: true });
  const file = new URL(`vo-scene${i + 1}.mp3`, dir);
  const only = process.env.ONLY ? process.env.ONLY.split(",").map(Number) : null;
  if (only ? !only.includes(i + 1) : (!force && existsSync(file))) return console.log("skip", lang, i + 1);
  const v = VOICE[lang];
  const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${v.voice}?output_format=mp3_44100_128`, {
    method: "POST",
    headers: { "xi-api-key": KEY, "content-type": "application/json" },
    body: JSON.stringify({ text, model_id: v.model, language_code: v.lang, voice_settings: v.settings }),
  });
  if (!r.ok) throw new Error(`TTS ${lang} ${i + 1}: ${r.status} ${(await r.text()).slice(0, 200)}`);
  await writeFile(file, Buffer.from(await r.arrayBuffer()));
  console.log("ok", lang, i + 1);
}
async function sfx(file, [text, dur]) {
  if (!force && existsSync(new URL(file, OUT))) return console.log("skip", file);
  const r = await fetch("https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_128", {
    method: "POST",
    headers: { "xi-api-key": KEY, "content-type": "application/json" },
    body: JSON.stringify({ text, duration_seconds: dur, prompt_influence: 0.5 }),
  });
  if (!r.ok) throw new Error(`SFX ${file} ${r.status} ${(await r.text()).slice(0, 200)}`);
  await writeFile(new URL(file, OUT), Buffer.from(await r.arrayBuffer()));
  console.log("ok", file);
}

if (what === "vo" || what === "all") {
  for (const lang of ["id", "en"]) for (let i = 0; i < vo[lang].length; i++) await tts(lang, i, vo[lang][i]);
  // durations (128 kbps CBR → bytes*8/128000 s) for scheduling inside Remotion
  const { statSync } = await import("node:fs");
  const dur = {};
  for (const lang of ["id", "en"]) dur[lang] = vo[lang].map((_, i) => +(statSync(new URL(`${lang}/vo-scene${i + 1}.mp3`, OUT)).size * 8 / 128000).toFixed(2));
  await writeFile(new URL("../src/lib/vo-durations.json", import.meta.url), JSON.stringify(dur, null, 2));
  console.log("durations", JSON.stringify(dur));
}
if (what === "sfx" || what === "all") for (const [f, a] of Object.entries(SFX)) await sfx(f, a);

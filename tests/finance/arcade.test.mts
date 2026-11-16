// Uji bank soal Arcade V6: tiap permainan pilihan ganda harus menghasilkan soal yang sah di SEMUA level.
import assert from "node:assert/strict";
import { ARCADE_MODES } from "../../src/lib/arcade-modes.ts";
import { ARCADE_LEVEL_NAMES, ARCADE_LEVEL_POINTS, ARCADE_LEVEL_XP, ARCADE_MAX_LEVEL } from "../../src/lib/family-types.ts";
import { buildChoiceItems, buildOrderStories, buildSentences, pickThreeWords } from "../../src/components/schoolchild/arcade-content.ts";
import { numberToEnglish } from "../../src/components/schoolchild/arcade-generators.ts";
import { STORY_CHALLENGES, challengeFor, joinAnswers } from "../../src/lib/story-challenges.ts";
import { questReward } from "../../src/lib/quest-engine.ts";

let passed = 0;
function t(name: string, fn: () => void) {
  fn();
  passed++;
  console.log(`  ok  ${name}`);
}

const CHOICE = new Set(["choice", "numeric", "clock", "silhouette"]);

t("katalog: id unik, 10 level, tabel hadiah lengkap", () => {
  assert.equal(new Set(ARCADE_MODES.map((m) => m.id)).size, ARCADE_MODES.length);
  assert.ok(ARCADE_MODES.length >= 49);
  assert.equal(ARCADE_MAX_LEVEL, 10);
  for (const arr of [ARCADE_LEVEL_NAMES, ARCADE_LEVEL_POINTS, ARCADE_LEVEL_XP]) assert.equal(arr.length, ARCADE_MAX_LEVEL + 1);
  for (let l = 2; l <= ARCADE_MAX_LEVEL; l++) assert.ok(ARCADE_LEVEL_POINTS[l] > ARCADE_LEVEL_POINTS[l - 1]);
});

t("pilihan ganda: semua mode x level x 6 putaran menghasilkan soal sah", () => {
  let total = 0;
  for (const m of ARCADE_MODES.filter((x) => CHOICE.has(x.engine))) {
    for (let level = 1; level <= ARCADE_MAX_LEVEL; level++) {
      for (let cursor = 0; cursor < 6; cursor++) {
        const items = buildChoiceItems(m.id, { seed: `anak|${m.id}|L${level}`, level, cursor });
        const where = `${m.id} L${level} c${cursor}`;
        assert.equal(items.length, level % 2 === 0 ? 6 : 5, `${where}: jumlah soal`);
        for (const it of items) {
          assert.ok(it.prompt.length > 3, `${where}: pertanyaan kosong`);
          assert.ok(it.options.length >= 2 && it.options.length <= 4, `${where}: ${it.options.length} pilihan (${it.prompt})`);
          assert.equal(new Set(it.options).size, it.options.length, `${where}: pilihan kembar (${it.prompt}: ${it.options.join(" | ")})`);
          assert.ok(it.answerIndex >= 0 && it.answerIndex < it.options.length, `${where}: jawaban tidak ada di pilihan (${it.prompt})`);
          assert.ok(!/NaN|undefined/.test(it.prompt + it.options.join("") + (it.explain ?? "")), `${where}: teks rusak (${it.prompt})`);
          total++;
        }
      }
    }
  }
  assert.ok(total > 10000);
});

t("mode non-pilihan-ganda tetap punya isi di level 1..10", () => {
  for (let level = 1; level <= ARCADE_MAX_LEVEL; level++) {
    const ctx = { seed: `anak|L${level}`, level, cursor: 0 };
    assert.ok(buildSentences(ctx).length >= 3);
    assert.ok(buildOrderStories(ctx).length >= 3);
    assert.equal(pickThreeWords(ctx).length, 3);
  }
});

t("angka bahasa Inggris", () => {
  assert.equal(numberToEnglish(7), "seven");
  assert.equal(numberToEnglish(14), "fourteen");
  assert.equal(numberToEnglish(40), "forty");
  assert.equal(numberToEnglish(58), "fifty-eight");
  assert.equal(numberToEnglish(305), "three hundred and five");
  assert.equal(numberToEnglish(1000), "one thousand");
});

t("tantangan cerita: deterministik per hari, berganti saat digeser", () => {
  assert.ok(STORY_CHALLENGES.length >= 52);
  // Jenis cerita diselang-seling: "Ganti Tantangan" tidak pernah memberi jenis yang sama dua kali berturut-turut di awal daftar.
  for (let i = 1; i < 32; i++) assert.notEqual(STORY_CHALLENGES[i].category, STORY_CHALLENGES[i - 1].category);
  assert.ok(STORY_CHALLENGES.filter((c) => c.id.startsWith("kasus-")).length >= 8);
  for (const c of STORY_CHALLENGES) for (const s of c.steps) assert.ok(s.ask.length > 10 && s.starter.endsWith(" "), c.id);
  assert.equal(new Set(STORY_CHALLENGES.map((c) => c.id)).size, STORY_CHALLENGES.length);
  const a = challengeFor("u1", "2026-11-16");
  assert.equal(challengeFor("u1", "2026-11-16").id, a.id);
  assert.notEqual(challengeFor("u1", "2026-11-16", 1).id, a.id);
  assert.equal(joinAnswers(["Aku main bola", " Seru sekali! ", ""]), "Aku main bola. Seru sekali!");
});

t("hadiah misi anak lebih besar daripada dewasa", () => {
  assert.ok(questReward("schoolchild", "daily").points > questReward("user", "daily").points);
  assert.ok(questReward("schoolchild", "weekly").points > questReward("user", "weekly").points);
  assert.equal(questReward("schoolchild", "daily").xp, questReward("user", "daily").xp);
});

console.log(`\n${passed} lulus, 0 gagal`);

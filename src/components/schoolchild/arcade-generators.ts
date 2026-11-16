/**
 * Permainan Arcade tambahan (V6): soal DIBANGKITKAN dari aturan, jadi tidak pernah habis dan tiap level (1..10)
 * punya angka/kata yang makin menantang. Murni data + fungsi deterministik (tanpa Math.random).
 * Juga memuat bank soal datar (`FLAT_BANKS`) yang diurutkan dari mudah ke sulit dan dibagi rata ke 5 tingkat isi.
 */
import { hashString, mulberry32, seededShuffle } from "@/lib/quest-engine";
import type { AnimalId } from "@/components/illustrations/GlyphCreatures";
import type { EmotionKey } from "@/components/illustrations/DetectiveAndStoryAssets";
import type { BuildCtx, ChoiceItem, ChoiceVisual } from "./arcade-content";
import type { Raw } from "./arcade-bank";

/* ───────────────────────── Alat bantu ───────────────────────── */

type Rand = () => number;
interface Draft {
  prompt: string;
  answer: string;
  wrong: string[];
  explain?: string;
  visual?: ChoiceVisual;
}

const clampLevel = (l: number) => Math.min(10, Math.max(1, Math.floor(l) || 1));
/** Tingkat isi 1..5 (dua level per tingkat). */
const tier = (l: number) => Math.ceil(clampLevel(l) / 2);
/** Level genap berisi 6 soal, level ganjil 5 soal. */
export const roundsFor = (l: number) => (clampLevel(l) % 2 === 0 ? 6 : 5);

const rint = (rand: Rand, min: number, max: number) => min + Math.floor(rand() * (max - min + 1));
const pick = <T,>(rand: Rand, arr: readonly T[]): T => arr[Math.floor(rand() * arr.length) % arr.length];
const num = (n: number) => n.toLocaleString("id-ID");
const rp = (n: number) => `Rp${num(n)}`;
const cap = (s: string) => s.charAt(0).toLocaleUpperCase("id-ID") + s.slice(1);

function sample<T>(rand: Rand, arr: readonly T[], n: number, skip: (v: T) => boolean = () => false): T[] {
  return seededShuffle(arr.filter((v) => !skip(v)), `${Math.floor(rand() * 1e9)}`).slice(0, n);
}

/** Pengecoh angka unik di sekitar jawaban. */
function near(answer: number, rand: Rand, steps: number[], n = 3, min = 0): number[] {
  const cand = seededShuffle(
    [...steps.map((s) => answer + s), ...steps.map((s) => answer - s)].filter((v) => v >= min && v !== answer),
    `${Math.floor(rand() * 1e9)}`
  );
  const out: number[] = [];
  for (const c of cand) if (!out.includes(c) && out.length < n) out.push(c);
  let k = 1;
  while (out.length < n) {
    const v = answer + k * (steps[0] || 1) + steps.length;
    if (v !== answer && !out.includes(v)) out.push(v);
    k += 1;
  }
  return out;
}

function build(modeId: string, ctx: BuildCtx, make: (rand: Rand, L: number, i: number) => Draft): ChoiceItem[] {
  const L = clampLevel(ctx.level);
  const rand = mulberry32(hashString(`${ctx.seed}|c${ctx.cursor}|${modeId}`));
  const seen = new Set<string>();
  const out: ChoiceItem[] = [];
  for (let i = 0; i < roundsFor(L); i++) {
    let d = make(rand, L, i);
    let key = d.prompt + JSON.stringify(d.visual ?? "");
    for (let g = 0; g < 12 && seen.has(key); g++) {
      d = make(rand, L, i);
      key = d.prompt + JSON.stringify(d.visual ?? "");
    }
    seen.add(key);
    const wrong = d.wrong.filter((w, k, arr) => w !== d.answer && arr.indexOf(w) === k);
    const options = seededShuffle([d.answer, ...wrong], `${ctx.seed}|c${ctx.cursor}|o|${i}`);
    out.push({
      id: `${modeId}-L${L}-${ctx.cursor}-${i}`,
      prompt: d.prompt,
      visual: d.visual,
      options,
      answerIndex: options.indexOf(d.answer),
      explain: d.explain ?? `Jawaban yang benar: ${d.answer}.`,
    });
  }
  return out;
}

/* ───────────────────────── Uang & Logika ───────────────────────── */

const MAX_BY_LEVEL = [0, 10, 20, 30, 50, 100, 200, 500, 1000, 2000, 5000];

const TIMES_RANGE: readonly (readonly [number, number, number, number])[] = [
  [0, 0, 0, 0],
  [1, 5, 1, 3],
  [1, 5, 1, 5],
  [2, 6, 2, 6],
  [2, 9, 2, 6],
  [2, 9, 2, 9],
  [3, 10, 3, 10],
  [6, 12, 6, 12],
  [11, 20, 2, 5],
  [11, 30, 3, 9],
  [12, 50, 6, 12],
];

const SHOP_ITEMS: readonly (readonly [string, number])[] = [
  ["pensil", 2000], ["penghapus", 1500], ["buku tulis", 4000], ["roti", 3500], ["susu kotak", 5000], ["penggaris", 3000],
  ["es teh", 2500], ["permen", 500], ["rautan", 2000], ["krayon", 12000], ["bola karet", 7000], ["stiker", 1000],
  ["jus buah", 6000], ["donat", 4500], ["tas kecil", 25000], ["buku cerita", 18000],
];

export const ANIMAL_NAME: Record<AnimalId, string> = {
  elephant: "gajah", giraffe: "jerapah", turtle: "kura-kura", lion: "singa", penguin: "pinguin", monkey: "monyet",
  rabbit: "kelinci", owl: "burung hantu", duck: "bebek", bee: "lebah", crab: "kepiting", dolphin: "lumba-lumba",
};
const ANIMALS = Object.keys(ANIMAL_NAME) as AnimalId[];

const genAdd = (ctx: BuildCtx) =>
  build("m-add", ctx, (rand, L) => {
    const max = MAX_BY_LEVEL[L];
    const a = rint(rand, Math.max(1, Math.floor(max / 10)), Math.max(2, Math.floor(max / 2)));
    const b = rint(rand, Math.max(1, Math.floor(max / 10)), Math.max(2, Math.floor(max / 2)));
    if (L >= 7) {
      const c = rint(rand, 1, Math.floor(max / 4));
      const ans = a + b + c;
      return { prompt: `${num(a)} + ${num(b)} + ${num(c)} = ...`, answer: num(ans), wrong: near(ans, rand, [1, 10, 100, 2]).map(num), explain: `${num(a)} + ${num(b)} + ${num(c)} = ${num(ans)}.` };
    }
    const ans = a + b;
    return { prompt: `${num(a)} + ${num(b)} = ...`, answer: num(ans), wrong: near(ans, rand, [1, 2, 10]).map(num), explain: `${num(a)} + ${num(b)} = ${num(ans)}.` };
  });

const genSub = (ctx: BuildCtx) =>
  build("m-sub", ctx, (rand, L) => {
    const max = MAX_BY_LEVEL[L];
    const a = rint(rand, Math.max(3, Math.floor(max / 3)), max);
    const b = rint(rand, 1, a - 1);
    const ans = a - b;
    return { prompt: `${num(a)} − ${num(b)} = ...`, answer: num(ans), wrong: near(ans, rand, [1, 2, 10]).map(num), explain: `${num(a)} − ${num(b)} = ${num(ans)}.` };
  });

const genTimes = (ctx: BuildCtx) =>
  build("m-times", ctx, (rand, L) => {
    const [a0, a1, b0, b1] = TIMES_RANGE[L];
    const a = rint(rand, a0, a1);
    const b = rint(rand, b0, b1);
    const ans = a * b;
    return { prompt: `${a} × ${b} = ...`, answer: num(ans), wrong: near(ans, rand, [a, b, 1, 2], 3, 1).map(num), explain: `${a} × ${b} = ${num(ans)}.` };
  });

const genDivide = (ctx: BuildCtx) =>
  build("m-divide", ctx, (rand, L) => {
    const [a0, a1, b0, b1] = TIMES_RANGE[L];
    const q = rint(rand, Math.max(1, a0), a1);
    const d = rint(rand, Math.max(2, b0), Math.max(2, b1));
    const total = q * d;
    const thing = pick(rand, ["permen", "kelereng", "kue", "stiker", "pensil"]);
    const prompt = L <= 4 ? `${total} ${thing} dibagi rata kepada ${d} anak. Tiap anak mendapat ...` : `${num(total)} ÷ ${d} = ...`;
    return { prompt, answer: num(q), wrong: near(q, rand, [1, 2, 3], 3, 1).map(num), explain: `${num(total)} ÷ ${d} = ${num(q)}.` };
  });

const genBigger = (ctx: BuildCtx) =>
  build("m-bigger", ctx, (rand, L, i) => {
    const max = MAX_BY_LEVEL[L] * 2;
    const n = L <= 2 ? 3 : 4;
    const set = new Set<number>();
    const base = rint(rand, Math.floor(max / 2), max);
    let guard = 0;
    while (set.size < n && guard < 80) {
      guard += 1;
      set.add(L >= 7 ? Math.max(1, base + rint(rand, -25, 25)) : rint(rand, 1, max));
    }
    const nums = Array.from(set);
    const smallest = L >= 3 && i % 2 === 1;
    const ans = smallest ? Math.min(...nums) : Math.max(...nums);
    return {
      prompt: `Mana angka yang paling ${smallest ? "kecil" : "besar"}?`,
      answer: num(ans),
      wrong: nums.filter((v) => v !== ans).map(num),
      explain: `Angka paling ${smallest ? "kecil" : "besar"} adalah ${num(ans)}.`,
      visual: { kind: "word", text: nums.map(num).join("  •  "), plain: true },
    };
  });

const genCount = (ctx: BuildCtx) =>
  build("m-count", ctx, (rand, L) => {
    const [a, b, c] = sample(rand, ANIMALS, 3);
    const nA = L <= 1 ? rint(rand, 1, 5) : L <= 2 ? rint(rand, 3, 9) : rint(rand, 3, Math.min(12, 4 + L));
    const nB = L <= 3 ? 0 : rint(rand, 2, Math.min(8, L));
    const nC = L <= 6 ? 0 : rint(rand, 2, 5);
    const items = seededShuffle(
      [...Array<AnimalId>(nA).fill(a), ...Array<AnimalId>(nB).fill(b), ...Array<AnimalId>(nC).fill(c)],
      `${Math.floor(rand() * 1e9)}`
    );
    return {
      prompt: nB === 0 ? `Ada berapa ${ANIMAL_NAME[a]} di gambar?` : `Hitung hanya ${ANIMAL_NAME[a]}. Ada berapa?`,
      answer: String(nA),
      wrong: near(nA, rand, [1, 2, 3], 3, 1).map(String),
      explain: `Ada ${nA} ${ANIMAL_NAME[a]}.`,
      visual: { kind: "animals", items },
    };
  });

const genShop = (ctx: BuildCtx) =>
  build("m-shop", ctx, (rand, L) => {
    const count = L <= 4 ? 2 : 3;
    const pool = L <= 3 ? SHOP_ITEMS.filter(([, p]) => p % 1000 === 0 && p <= 7000) : L <= 6 ? SHOP_ITEMS.filter(([, p]) => p <= 12000) : SHOP_ITEMS;
    const picked = sample(rand, pool, count);
    const qty = picked.map(() => (L >= 8 ? rint(rand, 1, 3) : 1));
    const total = picked.reduce((s, [, p], k) => s + p * qty[k], 0);
    const list = picked.map(([n, p], k) => `${qty[k] > 1 ? `${qty[k]} ` : ""}${n} (${rp(p)}${qty[k] > 1 ? " per buah" : ""})`).join(", ");
    return {
      prompt: `Kamu membeli ${list}. Berapa total yang harus dibayar?`,
      answer: rp(total),
      wrong: near(total, rand, [500, 1000, 2000, 5000], 3, 500).map(rp),
      explain: `${picked.map(([, p], k) => (qty[k] > 1 ? `${qty[k]} × ${rp(p)}` : rp(p))).join(" + ")} = ${rp(total)}.`,
    };
  });

const genOddEven = (ctx: BuildCtx) =>
  build("m-oddeven", ctx, (rand, L, i) => {
    const max = MAX_BY_LEVEL[L] * 2;
    if (L >= 9 && i % 2 === 0) {
      const a = rint(rand, 10, max);
      const b = rint(rand, 10, max);
      const even = (a + b) % 2 === 0;
      return { prompt: `Hasil ${num(a)} + ${num(b)} adalah bilangan ...`, answer: even ? "Genap" : "Ganjil", wrong: [even ? "Ganjil" : "Genap"], explain: `${num(a)} + ${num(b)} = ${num(a + b)}, bilangan ${even ? "genap" : "ganjil"}.` };
    }
    if (L >= 5) {
      const wantEven = rand() < 0.5;
      const target = rint(rand, 2, Math.floor(max / 2)) * 2 + (wantEven ? 0 : 1);
      const others = new Set<number>();
      let guard = 0;
      while (others.size < 3 && guard < 60) {
        guard += 1;
        const v = rint(rand, 2, Math.floor(max / 2)) * 2 + (wantEven ? 1 : 0);
        others.add(v);
      }
      return { prompt: `Mana yang termasuk bilangan ${wantEven ? "genap" : "ganjil"}?`, answer: num(target), wrong: Array.from(others).map(num), explain: `${num(target)} adalah bilangan ${wantEven ? "genap" : "ganjil"}.` };
    }
    const n = rint(rand, 1, max);
    const even = n % 2 === 0;
    return { prompt: `Angka ${num(n)} adalah bilangan ...`, answer: even ? "Genap" : "Ganjil", wrong: [even ? "Ganjil" : "Genap"], explain: `Angka terakhirnya ${n % 10}, jadi ${num(n)} bilangan ${even ? "genap" : "ganjil"}.` };
  });

/* ───────────────────────── Bahasa ───────────────────────── */

/** Kata + petunjuk, per tingkat isi (makin panjang). */
const CLUE_WORDS: readonly (readonly (readonly [string, string])[])[] = [
  [
    ["BUKU", "benda untuk dibaca"], ["BOLA", "benda bulat untuk ditendang"], ["MEJA", "tempat menaruh buku saat belajar"],
    ["SUSU", "minuman putih dari sapi"], ["TOPI", "dipakai di kepala"], ["GIGI", "disikat setiap pagi dan malam"],
    ["KAKI", "anggota tubuh untuk berjalan"], ["NASI", "makanan pokok dari beras"], ["ROTI", "makanan empuk dari tepung"],
    ["PITA", "hiasan rambut yang diikat"], ["IKAN", "hewan yang hidup di air"], ["AYAM", "unggas yang berkokok di pagi hari"],
  ],
  [
    ["RUMAH", "tempat tinggal keluarga"], ["PINTU", "tempat keluar masuk ruangan"], ["KUCING", "hewan yang mengeong"],
    ["PISANG", "buah kuning kesukaan monyet"], ["SEPATU", "alas kaki untuk ke sekolah"], ["BUNGA", "bagian tumbuhan yang harum dan indah"],
    ["PAYUNG", "dipakai saat hujan"], ["KURSI", "tempat untuk duduk"], ["SENDOK", "alat untuk makan sup"],
    ["BULAN", "benda langit yang terlihat di malam hari"], ["HUJAN", "air yang turun dari awan"], ["PASAR", "tempat orang berjual beli"],
  ],
  [
    ["SEKOLAH", "tempat kita belajar bersama guru"], ["SEPEDA", "kendaraan roda dua yang dikayuh"], ["JENDELA", "lubang di dinding tempat cahaya masuk"],
    ["KELINCI", "hewan bertelinga panjang"], ["PELANGI", "lengkung warna-warni setelah hujan"], ["SARAPAN", "makan di pagi hari"],
    ["GUNUNG", "dataran yang menjulang sangat tinggi"], ["LEMARI", "tempat menyimpan pakaian"], ["SELIMUT", "kain penghangat saat tidur"],
    ["PENSIL", "alat tulis dari kayu"], ["DOKTER", "orang yang mengobati pasien"], ["PETANI", "orang yang menanam padi"],
  ],
  [
    ["CELENGAN", "tempat menyimpan uang tabungan"], ["KERANJANG", "wadah anyaman untuk membawa barang"], ["MATAHARI", "sumber cahaya di siang hari"],
    ["PENGHAPUS", "alat untuk menghilangkan tulisan pensil"], ["KELUARGA", "ayah, ibu, kakak, dan adik"], ["BENDERA", "kain lambang negara yang dikibarkan"],
    ["JEMBATAN", "penghubung dua tepi sungai"], ["PENGGARIS", "alat untuk membuat garis lurus"], ["KACAMATA", "alat bantu melihat"],
    ["TABUNGAN", "uang yang disimpan sedikit demi sedikit"], ["SAHABAT", "teman yang sangat dekat"], ["LAPANGAN", "tanah luas untuk bermain bola"],
  ],
  [
    ["PERPUSTAKAAN", "tempat meminjam dan membaca buku"], ["PETUALANGAN", "perjalanan seru penuh pengalaman baru"], ["KEJUJURAN", "sifat selalu berkata benar"],
    ["KEMBALIAN", "sisa uang setelah membayar"], ["PENGELUARAN", "uang yang kita belanjakan"], ["KEBERSIHAN", "keadaan rapi dan bebas kotoran"],
    ["PERSAHABATAN", "hubungan baik antar teman dekat"], ["KEMERDEKAAN", "bebas dari penjajahan"], ["PEMANDANGAN", "keindahan alam yang kita lihat"],
    ["KESEHATAN", "keadaan tubuh yang bugar"], ["PENDIDIKAN", "proses belajar dan mengajar"], ["PENGETAHUAN", "segala hal yang kita ketahui"],
  ],
];

const VOWELS = ["A", "I", "U", "E", "O"];
const CONSONANTS = ["B", "D", "G", "H", "J", "K", "L", "M", "N", "P", "R", "S", "T", "W", "Y"];

const genMissing = (ctx: BuildCtx) =>
  build("l-missing", ctx, (rand, L) => {
    const [word, clue] = pick(rand, CLUE_WORDS[tier(L) - 1]);
    const pos = rint(rand, L <= 2 ? 1 : 0, word.length - 1);
    const letter = word[pos];
    const pool = VOWELS.includes(letter) ? VOWELS : CONSONANTS;
    return {
      prompt: `Huruf apa yang hilang? Petunjuk: ${clue}.`,
      answer: letter,
      wrong: sample(rand, pool, 3, (v) => v === letter),
      explain: `Katanya adalah ${word}.`,
      visual: { kind: "word", text: word.split("").map((c, k) => (k === pos ? "_" : c)).join("") },
    };
  });

const genScramble = (ctx: BuildCtx) =>
  build("l-scramble", ctx, (rand, L) => {
    const pool = CLUE_WORDS[tier(L) - 1];
    const [word, clue] = pick(rand, pool);
    let letters = seededShuffle(word.split(""), `${Math.floor(rand() * 1e9)}`);
    if (letters.join("") === word) letters = [...letters.slice(1), letters[0]];
    return {
      prompt: `Susun huruf acak ini menjadi kata.${L <= 6 ? ` Petunjuk: ${clue}.` : ""}`,
      answer: word,
      wrong: sample(rand, pool, 3, (w) => w[0] === word).map((w) => w[0]),
      explain: `Hurufnya membentuk kata ${word} (${clue}).`,
      visual: { kind: "word", text: letters.join("") },
    };
  });

const ONES = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];

export function numberToEnglish(n: number): string {
  if (n < 20) return ONES[n];
  if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? `-${ONES[n % 10]}` : "");
  if (n < 1000) return `${ONES[Math.floor(n / 100)]} hundred` + (n % 100 ? ` and ${numberToEnglish(n % 100)}` : "");
  return "one thousand";
}

const ENG_MAX = [0, 10, 10, 20, 20, 50, 100, 100, 500, 1000, 1000];

const genEngNumber = (ctx: BuildCtx) =>
  build("l-engnumber", ctx, (rand, L, i) => {
    const max = ENG_MAX[L];
    const n = rint(rand, L <= 2 ? 1 : Math.floor(max / 10), max);
    const cand = [n + 1, n - 1, n + 10, n - 10, n < 100 ? Number(String(n).split("").reverse().join("")) : n + 100, n >= 13 && n <= 19 ? (n - 10) * 10 : n + 2, n % 10 === 0 && n <= 90 ? n / 10 + 10 : n + 3];
    const wrongNums: number[] = [];
    for (const c of seededShuffle(cand, `${Math.floor(rand() * 1e9)}`)) {
      if (c >= 1 && c <= 1000 && c !== n && !wrongNums.includes(c) && wrongNums.length < 3) wrongNums.push(c);
    }
    if (i % 2 === 0) {
      return { prompt: `Apa bahasa Inggris dari angka ${num(n)}?`, answer: cap(numberToEnglish(n)), wrong: wrongNums.map((v) => cap(numberToEnglish(v))), explain: `${num(n)} dalam bahasa Inggris adalah “${numberToEnglish(n)}”.` };
    }
    return { prompt: `“${cap(numberToEnglish(n))}” adalah angka ...`, answer: num(n), wrong: wrongNums.map(num), explain: `“${numberToEnglish(n)}” berarti ${num(n)}.` };
  });

const ANIMAL_EN: Record<AnimalId, string> = {
  elephant: "Elephant", giraffe: "Giraffe", turtle: "Turtle", lion: "Lion", penguin: "Penguin", monkey: "Monkey",
  rabbit: "Rabbit", owl: "Owl", duck: "Duck", bee: "Bee", crab: "Crab", dolphin: "Dolphin",
};
const MORE_ANIMALS: readonly (readonly [string, string])[] = [
  ["kucing", "Cat"], ["anjing", "Dog"], ["kuda", "Horse"], ["sapi", "Cow"], ["kambing", "Goat"], ["ayam", "Chicken"], ["ikan", "Fish"],
  ["burung", "Bird"], ["ular", "Snake"], ["harimau", "Tiger"], ["beruang", "Bear"], ["katak", "Frog"], ["kupu-kupu", "Butterfly"],
  ["semut", "Ant"], ["tikus", "Mouse"], ["domba", "Sheep"], ["rusa", "Deer"], ["buaya", "Crocodile"], ["paus", "Whale"], ["laba-laba", "Spider"],
];

const genEngAnimal = (ctx: BuildCtx) =>
  build("l-enganimal", ctx, (rand, L, i) => {
    if (L >= 5 && i % 2 === 1) {
      const [idn, en] = pick(rand, MORE_ANIMALS);
      if (L >= 7 && rand() < 0.5) {
        return { prompt: `Apa bahasa Indonesia dari “${en}”?`, answer: cap(idn), wrong: sample(rand, MORE_ANIMALS, 3, (p) => p[1] === en).map((p) => cap(p[0])), explain: `“${en}” berarti ${idn}.` };
      }
      return { prompt: `Apa bahasa Inggris dari “${idn}”?`, answer: en, wrong: sample(rand, MORE_ANIMALS, 3, (p) => p[1] === en).map((p) => p[1]), explain: `${cap(idn)} dalam bahasa Inggris adalah “${en}”.` };
    }
    const a = pick(rand, ANIMALS);
    return {
      prompt: "Apa bahasa Inggris dari hewan ini?",
      answer: ANIMAL_EN[a],
      wrong: sample(rand, ANIMALS, L <= 2 ? 2 : 3, (v) => v === a).map((v) => ANIMAL_EN[v]),
      explain: `${cap(ANIMAL_NAME[a])} dalam bahasa Inggris adalah “${ANIMAL_EN[a]}”.`,
      visual: { kind: "animals", items: [a] },
    };
  });

const ENG_THEMES: readonly { name: string; pairs: readonly (readonly [string, string])[] }[] = [
  { name: "warna", pairs: [["merah", "Red"], ["biru", "Blue"], ["hijau", "Green"], ["kuning", "Yellow"], ["hitam", "Black"], ["putih", "White"], ["ungu", "Purple"], ["cokelat", "Brown"], ["merah muda", "Pink"], ["abu-abu", "Grey"]] },
  { name: "buah", pairs: [["apel", "Apple"], ["pisang", "Banana"], ["jeruk", "Orange"], ["anggur", "Grape"], ["semangka", "Watermelon"], ["nanas", "Pineapple"], ["mangga", "Mango"], ["stroberi", "Strawberry"], ["kelapa", "Coconut"], ["pepaya", "Papaya"]] },
  { name: "keluarga", pairs: [["ayah", "Father"], ["ibu", "Mother"], ["kakak laki-laki", "Brother"], ["saudara perempuan", "Sister"], ["kakek", "Grandfather"], ["nenek", "Grandmother"], ["paman", "Uncle"], ["bibi", "Aunt"]] },
  { name: "anggota tubuh", pairs: [["kepala", "Head"], ["tangan", "Hand"], ["kaki", "Foot"], ["mata", "Eye"], ["hidung", "Nose"], ["mulut", "Mouth"], ["telinga", "Ear"], ["rambut", "Hair"], ["gigi", "Teeth"], ["jari", "Finger"]] },
  { name: "benda sekolah", pairs: [["buku", "Book"], ["pensil", "Pencil"], ["tas", "Bag"], ["meja", "Table"], ["kursi", "Chair"], ["penggaris", "Ruler"], ["penghapus", "Eraser"], ["papan tulis", "Blackboard"], ["guru", "Teacher"], ["murid", "Student"]] },
  { name: "hari", pairs: [["Senin", "Monday"], ["Selasa", "Tuesday"], ["Rabu", "Wednesday"], ["Kamis", "Thursday"], ["Jumat", "Friday"], ["Sabtu", "Saturday"], ["Minggu", "Sunday"]] },
  { name: "alam", pairs: [["matahari", "Sun"], ["bulan", "Moon"], ["bintang", "Star"], ["hujan", "Rain"], ["awan", "Cloud"], ["gunung", "Mountain"], ["sungai", "River"], ["laut", "Sea"], ["pohon", "Tree"], ["bunga", "Flower"]] },
  { name: "makanan", pairs: [["nasi", "Rice"], ["roti", "Bread"], ["susu", "Milk"], ["telur", "Egg"], ["air", "Water"], ["gula", "Sugar"], ["garam", "Salt"], ["keju", "Cheese"], ["daging", "Meat"], ["sayur", "Vegetable"]] },
  { name: "kata kerja", pairs: [["makan", "Eat"], ["minum", "Drink"], ["tidur", "Sleep"], ["berlari", "Run"], ["membaca", "Read"], ["menulis", "Write"], ["bermain", "Play"], ["bernyanyi", "Sing"], ["berenang", "Swim"], ["melompat", "Jump"]] },
  { name: "kata sifat", pairs: [["besar", "Big"], ["kecil", "Small"], ["panas", "Hot"], ["dingin", "Cold"], ["cepat", "Fast"], ["lambat", "Slow"], ["senang", "Happy"], ["sedih", "Sad"], ["bersih", "Clean"], ["kotor", "Dirty"]] },
];

const genEngWords = (ctx: BuildCtx) =>
  build("l-engwords", ctx, (rand, L, i) => {
    const t = tier(L);
    const themes = ENG_THEMES.slice(Math.max(0, t * 2 - 4), t * 2);
    const theme = pick(rand, themes);
    const [idn, en] = pick(rand, theme.pairs);
    const others = sample(rand, theme.pairs, 3, (p) => p[1] === en);
    if (L >= 3 && i % 2 === 1) {
      return { prompt: `Apa bahasa Indonesia dari “${en}”?`, answer: cap(idn), wrong: others.map((p) => cap(p[0])), explain: `“${en}” berarti ${idn}.` };
    }
    return { prompt: `Apa bahasa Inggris dari “${idn}”? (${theme.name})`, answer: en, wrong: others.map((p) => p[1]), explain: `${cap(idn)} dalam bahasa Inggris adalah “${en}”.` };
  });

const WORD_GROUPS: readonly { name: string; words: readonly string[] }[] = [
  { name: "buah", words: ["Apel", "Jeruk", "Mangga", "Pisang", "Anggur", "Semangka", "Pepaya", "Rambutan"] },
  { name: "sayur", words: ["Bayam", "Wortel", "Kangkung", "Brokoli", "Kubis", "Terung", "Buncis", "Sawi"] },
  { name: "hewan", words: ["Kucing", "Sapi", "Kelinci", "Gajah", "Harimau", "Kambing", "Kuda", "Monyet"] },
  { name: "kendaraan", words: ["Sepeda", "Mobil", "Kereta", "Pesawat", "Kapal", "Bus", "Becak", "Truk"] },
  { name: "alat tulis", words: ["Pensil", "Penghapus", "Penggaris", "Pulpen", "Rautan", "Krayon", "Spidol", "Buku tulis"] },
  { name: "pakaian", words: ["Kemeja", "Celana", "Rok", "Jaket", "Kaus kaki", "Topi", "Sarung", "Kebaya"] },
  { name: "pekerjaan", words: ["Guru", "Dokter", "Petani", "Nelayan", "Polisi", "Pilot", "Perawat", "Koki"] },
  { name: "alat musik", words: ["Gitar", "Angklung", "Seruling", "Piano", "Gendang", "Biola", "Gamelan", "Drum"] },
  { name: "bunga", words: ["Mawar", "Melati", "Anggrek", "Tulip", "Kamboja", "Teratai", "Dahlia", "Kenanga"] },
  { name: "alat makan", words: ["Piring", "Sendok", "Garpu", "Gelas", "Mangkuk", "Cangkir", "Sumpit", "Teko"] },
];
/** Pasangan kelompok yang mirip (untuk level tinggi). */
const CLOSE_GROUPS: readonly (readonly [number, number])[] = [[0, 1], [0, 8], [1, 8], [4, 9], [5, 9], [2, 6], [3, 7]];

const genOddWord = (ctx: BuildCtx) =>
  build("l-oddword", ctx, (rand, L) => {
    let a = rint(rand, 0, WORD_GROUPS.length - 1);
    let b = (a + rint(rand, 1, WORD_GROUPS.length - 1)) % WORD_GROUPS.length;
    if (L >= 6) [a, b] = pick(rand, CLOSE_GROUPS);
    if (L >= 6 && rand() < 0.5) [a, b] = [b, a];
    const main = sample(rand, WORD_GROUPS[a].words, 3);
    const odd = pick(rand, WORD_GROUPS[b].words);
    return {
      prompt: "Mana kata yang BUKAN satu kelompok dengan yang lain?",
      answer: odd,
      wrong: main,
      explain: `${odd} termasuk ${WORD_GROUPS[b].name}, sedangkan yang lain termasuk ${WORD_GROUPS[a].name}.`,
    };
  });

/* ───────────────────────── Sains & Umum ───────────────────────── */

interface Fauna {
  name: string;
  move?: string;
  breed?: string;
  cover?: string;
  diet?: string;
  breath?: string;
}
const FAUNA: readonly Fauna[] = [
  { name: "Kucing", move: "Berjalan", breed: "Melahirkan", cover: "Rambut", diet: "Karnivora (pemakan daging)", breath: "Paru-paru" },
  { name: "Sapi", move: "Berjalan", breed: "Melahirkan", cover: "Rambut", diet: "Herbivora (pemakan tumbuhan)", breath: "Paru-paru" },
  { name: "Kambing", move: "Berjalan", breed: "Melahirkan", cover: "Rambut", diet: "Herbivora (pemakan tumbuhan)", breath: "Paru-paru" },
  { name: "Kuda", move: "Berjalan", breed: "Melahirkan", cover: "Rambut", diet: "Herbivora (pemakan tumbuhan)", breath: "Paru-paru" },
  { name: "Harimau", move: "Berjalan", breed: "Melahirkan", cover: "Rambut", diet: "Karnivora (pemakan daging)", breath: "Paru-paru" },
  { name: "Kelinci", move: "Melompat", breed: "Melahirkan", cover: "Rambut", diet: "Herbivora (pemakan tumbuhan)", breath: "Paru-paru" },
  { name: "Kanguru", move: "Melompat", breed: "Melahirkan", cover: "Rambut", diet: "Herbivora (pemakan tumbuhan)", breath: "Paru-paru" },
  { name: "Ayam", move: "Berjalan", breed: "Bertelur", cover: "Bulu", diet: "Omnivora (pemakan segala)", breath: "Paru-paru" },
  { name: "Burung elang", move: "Terbang", breed: "Bertelur", cover: "Bulu", diet: "Karnivora (pemakan daging)", breath: "Paru-paru" },
  { name: "Burung merpati", move: "Terbang", breed: "Bertelur", cover: "Bulu", breath: "Paru-paru" },
  { name: "Ikan mas", move: "Berenang", breed: "Bertelur", cover: "Sisik", breath: "Insang" },
  { name: "Ikan lele", move: "Berenang", breed: "Bertelur", breath: "Insang" },
  { name: "Ular", move: "Melata", breed: "Bertelur", cover: "Sisik", diet: "Karnivora (pemakan daging)", breath: "Paru-paru" },
  { name: "Katak", move: "Melompat", breed: "Bertelur" },
  { name: "Kura-kura", breed: "Bertelur", cover: "Cangkang", breath: "Paru-paru" },
  { name: "Kupu-kupu", move: "Terbang", breed: "Bertelur" },
  { name: "Lumba-lumba", move: "Berenang", breed: "Melahirkan", diet: "Karnivora (pemakan daging)", breath: "Paru-paru" },
  { name: "Paus", move: "Berenang", breed: "Melahirkan", breath: "Paru-paru" },
  { name: "Kelelawar", move: "Terbang", breed: "Melahirkan", cover: "Rambut", breath: "Paru-paru" },
  { name: "Gajah", move: "Berjalan", breed: "Melahirkan", diet: "Herbivora (pemakan tumbuhan)", breath: "Paru-paru" },
  { name: "Buaya", breed: "Bertelur", cover: "Sisik", diet: "Karnivora (pemakan daging)", breath: "Paru-paru" },
  { name: "Cacing", move: "Melata" },
];
type FaunaKey = "move" | "breed" | "cover" | "diet" | "breath";
const FAUNA_Q: Record<FaunaKey, { ask: (n: string) => string; all: string[] }> = {
  move: { ask: (n) => `${n} bergerak dengan cara ...`, all: ["Berjalan", "Terbang", "Berenang", "Melompat", "Melata"] },
  breed: { ask: (n) => `${n} berkembang biak dengan cara ...`, all: ["Bertelur", "Melahirkan"] },
  cover: { ask: (n) => `Tubuh ${n.toLocaleLowerCase("id-ID")} ditutupi ...`, all: ["Rambut", "Bulu", "Sisik", "Cangkang"] },
  diet: { ask: (n) => `${n} termasuk hewan ...`, all: ["Herbivora (pemakan tumbuhan)", "Karnivora (pemakan daging)", "Omnivora (pemakan segala)"] },
  breath: { ask: (n) => `${n} bernapas dengan ...`, all: ["Paru-paru", "Insang", "Trakea"] },
};
const FAUNA_KEYS: FaunaKey[] = ["move", "breed", "cover", "diet", "breath"];

const genHabitat = (ctx: BuildCtx) =>
  build("s-habitat", ctx, (rand, L) => {
    const keys = FAUNA_KEYS.slice(0, Math.min(5, tier(L) + 1));
    const key = pick(rand, keys);
    const animal = pick(rand, FAUNA.filter((f) => f[key]));
    const answer = animal[key] as string;
    const q = FAUNA_Q[key];
    return { prompt: q.ask(animal.name), answer, wrong: sample(rand, q.all, 3, (v) => v === answer), explain: `${animal.name}: ${answer.toLocaleLowerCase("id-ID")}.` };
  });

export const SHAPES = [
  { id: "triangle", name: "Segitiga", sides: 3 },
  { id: "square", name: "Persegi", sides: 4 },
  { id: "rectangle", name: "Persegi panjang", sides: 4 },
  { id: "circle", name: "Lingkaran", sides: 0 },
  { id: "pentagon", name: "Segi lima", sides: 5 },
  { id: "hexagon", name: "Segi enam", sides: 6 },
  { id: "rhombus", name: "Belah ketupat", sides: 4 },
  { id: "trapezoid", name: "Trapesium", sides: 4 },
  { id: "parallelogram", name: "Jajar genjang", sides: 4 },
  { id: "oval", name: "Oval", sides: 0 },
] as const;
export type ShapeId = (typeof SHAPES)[number]["id"];

const genShape = (ctx: BuildCtx) =>
  build("s-shape", ctx, (rand, L, i) => {
    const pool = L <= 2 ? SHAPES.slice(0, 4) : L <= 4 ? SHAPES.slice(0, 7) : SHAPES;
    const s = pick(rand, pool);
    if (L >= 9 && i % 2 === 0) {
      const a = pick(rand, SHAPES.filter((x) => x.sides > 0));
      const b = pick(rand, SHAPES.filter((x) => x.sides > 0));
      const ans = a.sides + b.sides;
      return { prompt: `Sebuah ${a.name.toLocaleLowerCase("id-ID")} dan sebuah ${b.name.toLocaleLowerCase("id-ID")}. Berapa jumlah semua sisinya?`, answer: String(ans), wrong: near(ans, rand, [1, 2, 3], 3, 1).map(String), explain: `${a.sides} + ${b.sides} = ${ans} sisi.` };
    }
    if (L >= 5 && s.sides > 0 && (L >= 7 ? i % 2 === 0 : true)) {
      const corner = L >= 7 && rand() < 0.5;
      return { prompt: `Berapa jumlah ${corner ? "titik sudut" : "sisi"} bangun ini?`, answer: String(s.sides), wrong: near(s.sides, rand, [1, 2, 3], 3, 1).map(String), explain: `${s.name} punya ${s.sides} sisi dan ${s.sides} titik sudut.`, visual: { kind: "shape", shape: s.id } };
    }
    return { prompt: "Apa nama bangun datar ini?", answer: s.name, wrong: sample(rand, pool, 3, (x) => x.id === s.id).map((x) => x.name), explain: `Itu adalah ${s.name.toLocaleLowerCase("id-ID")}.`, visual: { kind: "shape", shape: s.id } };
  });

const PATTERNS: readonly (readonly string[])[] = [
  ["ABAB", "AABB"],
  ["ABCABC", "AABAAB"],
  ["ABBABB", "AABBAABB", "ABCABC"],
  ["ABCDABCD", "ABACABAC", "AABCAABC"],
  ["ABCBABCB", "ABBCABBC", "ABCDDABCDD", "AABBCAABBC"],
];

const genPattern = (ctx: BuildCtx) =>
  build("s-pattern", ctx, (rand, L) => {
    const tpl = pick(rand, PATTERNS[tier(L) - 1]);
    const cast = sample(rand, ANIMALS, 5);
    // Ulang pola sampai cukup panjang, lalu sembunyikan anggota terakhir.
    const len = tpl.length + rint(rand, 1, Math.max(1, Math.floor(tpl.length / 2) - 1));
    const seq = Array.from({ length: len }, (_, k) => cast[tpl.charCodeAt(k % tpl.length) - 65]);
    const answer = seq[seq.length - 1];
    const used = Array.from(new Set(seq)).filter((a) => a !== answer);
    const wrong = [...used, ...cast.filter((a) => a !== answer && !used.includes(a))].slice(0, 3);
    return {
      prompt: "Lanjutkan polanya. Hewan apa yang cocok di tanda tanya?",
      answer: cap(ANIMAL_NAME[answer]),
      wrong: wrong.map((a) => cap(ANIMAL_NAME[a])),
      explain: `Polanya berulang, jadi berikutnya ${ANIMAL_NAME[answer]}.`,
      visual: { kind: "animals", items: seq, hideLast: true },
    };
  });

const DAYS = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"];
const MONTHS = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
const MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const mod = (n: number, m: number) => ((n % m) + m) % m;

const genDayMonth = (ctx: BuildCtx) =>
  build("s-daymonth", ctx, (rand, L, i) => {
    const t = tier(L);
    const kind = t === 1 ? 0 : t === 2 ? i % 2 : t === 3 ? i % 3 : (i + L) % 4;
    if (kind === 0) {
      const d = rint(rand, 0, 6);
      const k = t === 1 ? 1 : rint(rand, 1, t >= 4 ? 10 : 3);
      const back = t >= 2 && rand() < 0.4;
      const ans = DAYS[mod(d + (back ? -k : k), 7)];
      return { prompt: k === 1 ? `Hari ${back ? "sebelum" : "setelah"} ${DAYS[d]} adalah ...` : `${k} hari ${back ? "sebelum" : "setelah"} hari ${DAYS[d]} adalah hari ...`, answer: ans, wrong: sample(rand, DAYS, 3, (v) => v === ans), explain: `Jawabannya hari ${ans}.` };
    }
    if (kind === 1) {
      const m = rint(rand, 0, 11);
      const k = t <= 3 ? 1 : rint(rand, 2, 5);
      const back = rand() < 0.4;
      const ans = MONTHS[mod(m + (back ? -k : k), 12)];
      return { prompt: k === 1 ? `Bulan ${back ? "sebelum" : "setelah"} ${MONTHS[m]} adalah ...` : `${k} bulan ${back ? "sebelum" : "setelah"} ${MONTHS[m]} adalah bulan ...`, answer: ans, wrong: sample(rand, MONTHS, 3, (v) => v === ans), explain: `Jawabannya bulan ${ans}.` };
    }
    if (kind === 2) {
      const m = rint(rand, 0, 11);
      return { prompt: `Bulan ke-${m + 1} dalam satu tahun adalah ...`, answer: MONTHS[m], wrong: sample(rand, MONTHS, 3, (v) => v === MONTHS[m]), explain: `Bulan ke-${m + 1} adalah ${MONTHS[m]}.` };
    }
    const m = pick(rand, [0, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    const ans = MONTH_DAYS[m];
    return { prompt: `Berapa jumlah hari dalam bulan ${MONTHS[m]}?`, answer: `${ans} hari`, wrong: [28, 30, 31, 29].filter((v) => v !== ans).slice(0, 3).map((v) => `${v} hari`), explain: `Bulan ${MONTHS[m]} punya ${ans} hari.` };
  });

const UNITS: readonly (readonly [string, string, number])[] = [
  ["minggu", "hari", 7], ["jam", "menit", 60], ["tahun", "bulan", 12], ["lusin", "buah", 12],
  ["menit", "detik", 60], ["meter", "cm", 100], ["windu", "tahun", 8], ["kodi", "lembar", 20],
  ["kg", "gram", 1000], ["km", "meter", 1000], ["liter", "ml", 1000], ["abad", "tahun", 100],
];

const genConvert = (ctx: BuildCtx) =>
  build("s-convert", ctx, (rand, L, i) => {
    const t = tier(L);
    const pool = UNITS.slice(0, Math.min(UNITS.length, 2 + t * 2));
    const [big, small, f] = pick(rand, pool);
    const k = t === 1 ? rint(rand, 1, 2) : rint(rand, 1, 2 + t);
    if (t >= 4 && i % 2 === 1) {
      return { prompt: `${num(k * f)} ${small} = ... ${big}`, answer: `${k} ${big}`, wrong: near(k, rand, [1, 2, 3], 3, 1).map((v) => `${v} ${big}`), explain: `1 ${big} = ${num(f)} ${small}, jadi ${num(k * f)} ${small} = ${k} ${big}.` };
    }
    const ans = k * f;
    return { prompt: `${k} ${big} = ... ${small}`, answer: `${num(ans)} ${small}`, wrong: near(ans, rand, [f, Math.max(1, Math.round(f / 2)), Math.max(1, Math.round(f / 10))], 3, 1).map((v) => `${num(v)} ${small}`), explain: `1 ${big} = ${num(f)} ${small}, jadi ${k} ${big} = ${num(ans)} ${small}.` };
  });

/* ───────────────────────── Empati ───────────────────────── */

const EMO_LABEL: Record<EmotionKey, string> = { happy: "Senang", proud: "Bangga", grateful: "Bersyukur", sad: "Sedih", angry: "Marah", anxious: "Cemas" };
const EMO_KEYS = Object.keys(EMO_LABEL) as EmotionKey[];
const EMO_SITUATIONS: Record<EmotionKey, readonly string[]> = {
  happy: ["Kamu diajak bermain ke taman oleh sahabatmu.", "Ibu memasak makanan kesukaanmu.", "Hari ini sekolah mengadakan piknik.", "Kamu mendapat kado ulang tahun."],
  proud: ["Kamu berhasil membaca puisi di depan kelas.", "Tabunganmu akhirnya cukup untuk membeli buku.", "Kamu belajar keras dan nilaimu naik.", "Gambarmu dipajang di dinding kelas."],
  grateful: ["Teman meminjamkan payung saat hujan.", "Ayah menjemputmu padahal sedang lelah.", "Nenek merawatmu ketika kamu sakit.", "Guru sabar mengajarimu sampai mengerti."],
  sad: ["Mainan kesayanganmu rusak.", "Sahabatmu pindah ke kota lain.", "Kamu tidak diajak bermain saat istirahat.", "Hewan peliharaanmu sakit."],
  angry: ["Adik mencoret buku PR-mu.", "Temanmu merebut bola tanpa izin.", "Seseorang mengejek temanmu.", "Antreanmu diserobot orang lain."],
  anxious: ["Besok kamu harus maju presentasi.", "Kamu lupa belajar padahal ada ulangan.", "Kamu tersesat sebentar di pasar.", "Kamu menunggu hasil lomba diumumkan."],
};

const genEmoFace = (ctx: BuildCtx) =>
  build("e-emoface", ctx, (rand, L, i) => {
    const e = pick(rand, EMO_KEYS);
    const answer = EMO_LABEL[e];
    const wrong = sample(rand, EMO_KEYS, L <= 2 ? 2 : 3, (k) => k === e).map((k) => EMO_LABEL[k]);
    if (L >= 5 && i % 2 === 1) {
      return { prompt: `${pick(rand, EMO_SITUATIONS[e])} Perasaan yang paling cocok adalah ...`, answer, wrong, explain: `Perasaan yang paling cocok: ${answer.toLocaleLowerCase("id-ID")}. Semua perasaan itu boleh dirasakan.` };
    }
    return { prompt: "Wajah ini sedang merasa apa?", answer, wrong, explain: `Wajah itu menunjukkan perasaan ${answer.toLocaleLowerCase("id-ID")}.`, visual: { kind: "emotion", emotion: e } };
  });

/* ───────────────────────── Daftar pembangkit ───────────────────────── */

export const GENERATORS: Record<string, (ctx: BuildCtx) => ChoiceItem[]> = {
  "m-add": genAdd,
  "m-sub": genSub,
  "m-times": genTimes,
  "m-divide": genDivide,
  "m-bigger": genBigger,
  "m-count": genCount,
  "m-shop": genShop,
  "m-oddeven": genOddEven,
  "l-missing": genMissing,
  "l-scramble": genScramble,
  "l-engnumber": genEngNumber,
  "l-enganimal": genEngAnimal,
  "l-engwords": genEngWords,
  "l-oddword": genOddWord,
  "s-habitat": genHabitat,
  "s-shape": genShape,
  "s-pattern": genPattern,
  "s-daymonth": genDayMonth,
  "s-convert": genConvert,
  "e-emoface": genEmoFace,
};

/* ───────────────────────── Bank soal datar (mudah → sulit) ───────────────────────── */

export const FLAT_BANKS: Record<string, readonly Raw[]> = {
  "l-synonym": [
    ["Persamaan kata “senang” adalah ...", "Gembira", "Sedih", "Marah"],
    ["Persamaan kata “pintar” adalah ...", "Pandai", "Malas", "Lambat"],
    ["Persamaan kata “indah” adalah ...", "Cantik", "Kotor", "Gelap"],
    ["Persamaan kata “besar” adalah ...", "Raksasa", "Mungil", "Tipis"],
    ["Persamaan kata “cepat” adalah ...", "Kilat", "Lambat", "Pelan"],
    ["Persamaan kata “rumah” adalah ...", "Tempat tinggal", "Sekolah", "Jalan"],
    ["Persamaan kata “melihat” adalah ...", "Memandang", "Mendengar", "Mencium"],
    ["Persamaan kata “takut” adalah ...", "Ngeri", "Berani", "Bangga"],
    ["Persamaan kata “kawan” adalah ...", "Teman", "Musuh", "Tamu"],
    ["Persamaan kata “lezat” adalah ...", "Enak", "Hambar", "Pahit"],
    ["Persamaan kata “mulai” adalah ...", "Awal", "Akhir", "Tengah"],
    ["Persamaan kata “rajin” adalah ...", "Giat", "Malas", "Lalai"],
    ["Persamaan kata “hemat” adalah ...", "Irit", "Boros", "Royal"],
    ["Persamaan kata “bohong” adalah ...", "Dusta", "Jujur", "Benar"],
    ["Persamaan kata “cemas” adalah ...", "Khawatir", "Tenang", "Lega"],
    ["Persamaan kata “sunyi” adalah ...", "Sepi", "Ramai", "Bising"],
    ["Persamaan kata “hadiah” adalah ...", "Kado", "Hukuman", "Utang"],
    ["Persamaan kata “pulang” adalah ...", "Kembali", "Pergi", "Berangkat"],
    ["Persamaan kata “gagah” adalah ...", "Perkasa", "Lemah", "Loyo"],
    ["Persamaan kata “bijak” adalah ...", "Arif", "Ceroboh", "Gegabah"],
    ["Persamaan kata “makmur” adalah ...", "Sejahtera", "Melarat", "Susah"],
    ["Persamaan kata “gigih” adalah ...", "Tekun", "Menyerah", "Lesu"],
    ["Persamaan kata “mufakat” adalah ...", "Sepakat", "Bertengkar", "Berpisah"],
    ["Persamaan kata “angkuh” adalah ...", "Sombong", "Rendah hati", "Ramah"],
    ["Persamaan kata “dermawan” adalah ...", "Murah hati", "Kikir", "Pelit"],
  ],
  "s-senses": [
    ["Kita melihat dengan ...", "Mata", "Telinga", "Hidung"],
    ["Kita mendengar dengan ...", "Telinga", "Mata", "Lidah"],
    ["Kita mencium bau dengan ...", "Hidung", "Kulit", "Mata"],
    ["Kita merasakan manis dan asin dengan ...", "Lidah", "Hidung", "Telinga"],
    ["Kita merasakan panas dan dingin dengan ...", "Kulit", "Mata", "Lidah"],
    ["Bagian tubuh untuk mengunyah makanan adalah ...", "Gigi", "Hidung", "Lutut"],
    ["Bagian tubuh untuk berjalan adalah ...", "Kaki", "Tangan", "Telinga"],
    ["Bagian tubuh untuk memegang benda adalah ...", "Tangan", "Kaki", "Punggung"],
    ["Jumlah indra manusia ada ...", "Lima", "Tiga", "Tujuh"],
    ["Indra peraba adalah ...", "Kulit", "Lidah", "Hidung"],
    ["Organ yang memompa darah ke seluruh tubuh adalah ...", "Jantung", "Paru-paru", "Lambung"],
    ["Makanan dicerna di dalam ...", "Lambung", "Jantung", "Otak"],
    ["Organ untuk berpikir adalah ...", "Otak", "Hati", "Ginjal"],
    ["Rangka tubuh kita tersusun dari ...", "Tulang", "Otot", "Kulit"],
    ["Indra pengecap disebut juga ...", "Lidah", "Kulit", "Mata"],
    ["Bagian mata yang berwarna hitam di tengah disebut ...", "Pupil", "Alis", "Kelopak"],
    ["Bagian telinga yang terlihat dari luar disebut ...", "Daun telinga", "Gendang telinga", "Rumah siput"],
    ["Organ yang menyaring darah dan menghasilkan urine adalah ...", "Ginjal", "Jantung", "Lambung"],
    ["Rasa pahit paling terasa di bagian lidah ...", "Pangkal (belakang)", "Ujung depan", "Bawah lidah"],
    ["Sendi yang membuat lengan bisa ditekuk berada di ...", "Siku", "Jari kaki", "Punggung"],
  ],
  "e-manners": [
    ["Saat meminta bantuan, kita mengucapkan ...", "Tolong", "Cepat", "Hei"],
    ["Setelah dibantu, kita mengucapkan ...", "Terima kasih", "Sudah ya", "Lagi dong"],
    ["Saat berbuat salah, kita mengucapkan ...", "Maaf", "Biarin", "Bukan aku"],
    ["Saat lewat di depan orang tua, kita mengucapkan ...", "Permisi", "Awas", "Minggir"],
    ["Saat bertemu guru di pagi hari, kita mengucapkan ...", "Selamat pagi", "Selamat malam", "Dadah"],
    ["Sebelum makan sebaiknya kita ...", "Mencuci tangan dan berdoa", "Langsung makan", "Bermain dulu"],
    ["Saat teman berbicara, sebaiknya kita ...", "Mendengarkan", "Memotong pembicaraan", "Pergi"],
    ["Saat ingin meminjam pensil teman, kita ...", "Meminta izin dulu", "Langsung mengambil", "Merebutnya"],
    ["Saat bersin atau batuk, sebaiknya kita ...", "Menutup mulut", "Menghadap teman", "Berteriak"],
    ["Saat masuk rumah orang, kita ...", "Mengetuk pintu dan memberi salam", "Langsung masuk", "Berteriak dari luar"],
    ["Saat mengantre di kantin, sebaiknya kita ...", "Menunggu giliran", "Menyerobot", "Mendorong teman"],
    ["Bila menerima hadiah yang tidak kita sukai, sebaiknya ...", "Tetap berterima kasih", "Mengembalikannya dengan kesal", "Mengejek hadiahnya"],
    ["Saat orang tua memanggil, sebaiknya kita ...", "Segera menjawab dan datang", "Pura-pura tidak dengar", "Menjawab sambil marah"],
    ["Saat berbicara dengan orang yang lebih tua, kita memakai bahasa yang ...", "Sopan", "Kasar", "Keras-keras"],
    ["Di perpustakaan, sebaiknya kita ...", "Berbicara pelan", "Berlari-lari", "Bernyanyi keras"],
    ["Saat tidak sengaja menyenggol orang, kita ...", "Meminta maaf", "Diam saja", "Menyalahkannya"],
    ["Saat tamu datang ke rumah, kita ...", "Menyapa dengan ramah", "Bersembunyi sambil mengejek", "Mengusirnya"],
    ["Saat pendapat teman berbeda dengan kita, sebaiknya ...", "Menghargai pendapatnya", "Menertawakannya", "Memaksakan pendapat kita"],
    ["Saat menang lomba, sikap yang baik adalah ...", "Bersyukur dan tidak sombong", "Mengejek yang kalah", "Pamer ke semua orang"],
    ["Saat kalah lomba, sikap yang baik adalah ...", "Memberi selamat kepada pemenang", "Marah-marah", "Menuduh juri curang"],
  ],
  "e-safety": [
    ["Sebelum menyeberang jalan, kita ...", "Melihat kanan dan kiri", "Langsung berlari", "Menutup mata"],
    ["Bermain korek api itu ...", "Berbahaya", "Aman", "Seru dan boleh"],
    ["Saat naik sepeda, sebaiknya memakai ...", "Helm", "Sandal licin", "Kacamata hitam"],
    ["Bila orang tak dikenal mengajak pergi, kita ...", "Menolak dan memberi tahu orang tua", "Ikut saja", "Meminta hadiah dulu"],
    ["Tempat yang aman untuk bermain bola adalah ...", "Lapangan", "Jalan raya", "Rel kereta"],
    ["Bila lantai basah dan licin, kita sebaiknya ...", "Berjalan pelan-pelan", "Berlari", "Melompat-lompat"],
    ["Memasukkan jari ke stopkontak listrik itu ...", "Berbahaya", "Aman", "Lucu"],
    ["Saat naik mobil, kita memakai ...", "Sabuk pengaman", "Selimut", "Payung"],
    ["Obat hanya boleh diminum bila ...", "Diberikan oleh orang tua atau dokter", "Rasanya manis", "Warnanya menarik"],
    ["Bila menemukan benda tajam di lantai, kita ...", "Memberi tahu orang dewasa", "Memainkannya", "Melemparnya ke teman"],
    ["Menyeberang jalan paling aman di ...", "Zebra cross", "Tikungan", "Tengah jalan mana saja"],
    ["Saat ada petir dan hujan lebat, sebaiknya kita ...", "Berteduh di dalam rumah", "Berdiri di bawah pohon tinggi", "Bermain di lapangan"],
    ["Bila tersesat di tempat ramai, kita mencari ...", "Petugas keamanan atau pusat informasi", "Orang asing yang mengajak pergi", "Jalan keluar sendiri sejauh mungkin"],
    ["Berenang paling aman bila ...", "Diawasi orang dewasa", "Sendirian di sungai deras", "Setelah makan sangat kenyang"],
    ["Bila ada asap dan kebakaran, kita ...", "Segera keluar dan mencari bantuan", "Bersembunyi di lemari", "Mengambil mainan dulu"],
    ["Data seperti alamat rumah sebaiknya ...", "Tidak dibagikan kepada orang asing di internet", "Ditulis di kolom komentar", "Dikirim ke siapa saja"],
    ["Bila ada pesan dari orang tak dikenal yang meminta foto, kita ...", "Tidak membalas dan memberi tahu orang tua", "Mengirimkannya", "Membalas dengan alamat rumah"],
    ["Saat gempa dan kita berada di dalam kelas, sebaiknya ...", "Berlindung di bawah meja", "Berdiri dekat jendela kaca", "Berlari sambil mendorong teman"],
    ["Kata sandi akun sebaiknya ...", "Dirahasiakan", "Dibagikan ke teman sekelas", "Ditulis di papan tulis"],
    ["Bila teman mengajak melakukan hal berbahaya, kita ...", "Berani menolak", "Ikut supaya dianggap keren", "Mengajak teman lain juga"],
  ],
  "e-healthy": [
    ["Kita menyikat gigi minimal ... sehari.", "Dua kali", "Sekali seminggu", "Tidak perlu"],
    ["Sebelum makan kita mencuci ...", "Tangan", "Rambut", "Sepatu"],
    ["Minuman yang paling sehat adalah ...", "Air putih", "Minuman bersoda", "Sirup manis"],
    ["Sayur dan buah membuat tubuh ...", "Sehat", "Lemas", "Sakit"],
    ["Tidur malam yang cukup membuat kita ...", "Segar di pagi hari", "Mengantuk di sekolah", "Mudah sakit"],
    ["Mandi sebaiknya dilakukan ...", "Dua kali sehari", "Seminggu sekali", "Sebulan sekali"],
    ["Sampah sebaiknya dibuang di ...", "Tempat sampah", "Sungai", "Jalan"],
    ["Olahraga membuat tubuh menjadi ...", "Kuat dan bugar", "Lemah", "Malas"],
    ["Makan permen terlalu banyak bisa membuat gigi ...", "Berlubang", "Makin kuat", "Makin putih"],
    ["Kuku yang panjang dan kotor sebaiknya ...", "Dipotong", "Dibiarkan", "Digigit"],
    ["Sarapan penting supaya kita ...", "Punya tenaga untuk belajar", "Cepat mengantuk", "Malas bergerak"],
    ["Menonton layar terlalu lama bisa membuat mata ...", "Lelah", "Makin tajam", "Makin sehat"],
    ["Makanan yang mengandung banyak vitamin adalah ...", "Buah-buahan", "Permen", "Keripik"],
    ["Mencuci tangan yang benar memakai ...", "Sabun dan air mengalir", "Air saja sebentar", "Tisu kering"],
    ["Minum air putih yang cukup membantu tubuh agar tidak ...", "Dehidrasi", "Tumbuh", "Tidur"],
    ["Makanan sumber protein contohnya ...", "Telur dan ikan", "Gula dan permen", "Es sirup"],
    ["Jajan sembarangan yang dihinggapi lalat bisa menyebabkan ...", "Sakit perut", "Badan kuat", "Gigi sehat"],
    ["Susu dan ikan teri baik untuk tulang karena mengandung ...", "Kalsium", "Gula", "Pewarna"],
    ["Posisi duduk yang baik saat belajar adalah ...", "Tegak dengan jarak baca cukup", "Membungkuk dekat buku", "Tiduran di lantai"],
    ["Makanan bergizi seimbang berisi ...", "Nasi, lauk, sayur, dan buah", "Hanya nasi dan kerupuk", "Hanya makanan manis"],
  ],
};

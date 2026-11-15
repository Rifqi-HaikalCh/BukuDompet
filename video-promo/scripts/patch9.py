import json

v = {
  "id": [
    "[curious] Baru pertengahan bulan... [sighs] tapi uangnya sudah habis entah ke mana?",
    "[excited] Catat kas cuma beberapa detik! Setiap catatan memberimu poin dan pengalaman!",
    "[cheerfully] Rajin mencatat, dan biome-mu tumbuh! Jaga streak harian, rawat Mochi dan pet kesayanganmu, [excited] lalu melangkah makin jauh: setiap pijakan menyimpan hadiah!",
    "[curious] Pengeluaran mencurigakan? [confident] Detektif Kas menemukan kebocoran halus, dan Penjaga Belanja melindungi dompetmu!",
    "[excited] Untuk anak sekolah, ada Arcade yang seru! Main kuis uang dan logika, lalu kumpulkan poin dan medali!",
    "[excited] Poinmu bernilai! Tukar jadi uang lewat persetujuan orang tua, atau dandani pet kesayanganmu!",
    "[warmly] Di Beranda Keluarga, lihat kemajuan setiap anggota, saling beri semangat, cek peringkat keaktifan, [cheerfully] dan ngobrol bersama!",
    "[excited] BukuDompet! Ubah kebiasaan uang jadi petualangan keluarga yang hangat. [cheerfully] Mulai hari ini!"
  ],
  "en": [
    "[curious] Only halfway through the month... [sighs] and your money has vanished into thin air?",
    "[excited] Log your spending in seconds! Every entry earns you points and experience!",
    "[cheerfully] Keep logging, and your biome grows! Protect your daily streak, look after Mochi and your pet, [excited] then walk further: every stepping stone hides a reward!",
    "[curious] Spotted something suspicious? [confident] The Spending Detective finds the tiny leaks, and Spend Guards protect your wallet!",
    "[excited] For school kids, there's a brilliant Arcade! Play money and logic games, then collect points and medals!",
    "[excited] Your points are worth real value! Cash them in with a parent's approval, or dress up your adorable pet!",
    "[warmly] In the Family Home, see everyone's progress, cheer each other on, check the activity ranking, [cheerfully] and chat together!",
    "[excited] BukuDompet! Turn money habits into a warm family adventure. [cheerfully] Start today!"
  ]
}
json.dump(v, open('src/lib/vo.json', 'w', encoding='utf8'), ensure_ascii=False, indent=2)

p = 'scripts/gen-audio.mjs'
s = open(p, encoding='utf8').read()
a = s.index('const VOICE = {')
b = s.index('const SFX = {')
s = s[:a] + '''const VOICE = {
  // eleven_v3 = most expressive model; [audio tags] in the script steer delivery (excited, cheerfully, curious...).
  id: { voice: process.env.ID_VOICE ?? "cgSgspJ2msm6clMCkdW9" /* Jessica — playful, bright */, model: process.env.ID_MODEL ?? "eleven_v3", lang: "id",
    settings: { stability: 0.0, similarity_boost: 0.8 } },
  en: { voice: process.env.EN_VOICE ?? "Xb7hH8MSUJpSbSDYk0k2" /* Alice — British */, model: "eleven_v3", lang: "en",
    settings: { stability: 0.0, similarity_boost: 0.8 } },
};

''' + s[b:]
open(p, 'w', encoding='utf8').write(s)

p = 'src/Promo.tsx'
s = open(p, encoding='utf8').read()
s = s.replace('const duck = (frame: number', 'const SFX_GAIN = 0.5; // sound effects sit well under the voiceover\nconst duck = (frame: number')
s = s.replace('let v = 0.5;', 'let v = 0.3;').replace('v = Math.min(v, 0.5 - 0.36 * dip);', 'v = Math.min(v, 0.3 - 0.22 * dip);')
s = s.replace('<Audio src={s.src} volume={s.vol} />', '<Audio src={s.src} volume={s.vol * SFX_GAIN} />')
s = s.replace('<Audio src={staticFile(w.file)} volume={1} playbackRate={w.rate} />', '<Audio src={staticFile(w.file)} volume={1} playbackRate={w.rate} />')
open(p, 'w', encoding='utf8').write(s)
print("ok")

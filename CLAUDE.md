# Aturan repo BukuDompet

## Apa yang boleh masuk git
Repo ini hanya berisi yang dibutuhkan untuk membangun dan menjalankan aplikasi web:
`src/`, `public/`, `supabase/` (migrasi & skrip SQL), `tests/` + `scripts/` (uji otomatis `npm test`),
serta berkas konfigurasi di root (`package.json`, `next.config.ts`, `tsconfig*.json`, dll.).

Yang TIDAK boleh di-commit (sudah di `.gitignore`, simpan di `D:\BukuDompet\Penyimpanan lokal`):
- `video-promo/` — proyek video Remotion, aset audio/video, hasil render
- `docs/`, `agentKit/` — dokumen rancangan, PDF, skenario
- `.agents/`, `.claude/`, `skills-lock.json` — konfigurasi agen AI lokal
- berkas media lepas (`*.mp4`, `*.mov`, `*.wav`, `*.psd`)

Aturan untuk agen:
- Jangan `git add -f` berkas yang di-ignore, dan jangan menghapus pola di `.gitignore`/`.vercelignore` tanpa diminta.
- Aset media baru untuk aplikasi diletakkan di `public/` dan harus kecil (gambar terkompres, bukan video).
- Berkas kerja sementara (skrip patch, tangkapan layar, render) diletakkan di luar repo.
- `.vercelignore` mengecualikan `tests/`, `scripts/`, `supabase/` dari unggahan deploy; jangan impor berkas
  dari folder itu di kode `src/`.

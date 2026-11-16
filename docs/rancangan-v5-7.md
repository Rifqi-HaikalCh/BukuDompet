# Rancangan V5.7 — Portal, ruang terpisah, target mandiri, catat tanggal lampau

## Masalah yang dijawab
Anak dan orang tua kesulitan menemukan fitur karena satu menu memuat semuanya. Solusinya memecah aplikasi menjadi
**lima ruang** dan hanya menampilkan menu ruang yang sedang dibuka.

## Peta informasi

```
Masuk → PORTAL (/app)  ── sapaan + pet + streak + poin + tombol Catat Kas
          │
          ├─ Kas        /app/kas            Jurnal Kas
          │             /app/kas/dompet     Dompet · Celengan · Kebutuhan Darurat
          │             /app/kas/peta       Peta Jalur
          ├─ Chat       /app/chat           Chat Keluarga
          ├─ Postingan  /app/postingan      Kegiatan & postingan
          │             /app/postingan/peringkat    Poin & streak terbanyak
          │             /app/postingan/notifikasi   Streak padam & pemberitahuan sistem
          ├─ Pet        /app/pets?tab=wardrobe|shop|kandang   Lemari · Butik · Adopsi
          └─ Misi       /app/quests
```

Anak SD: ruang Kas menjadi **Cerita** (`/app/journey`: Peta Cerita, Games, Celengan).
Rute lama (`/app/journey?tab=dompet`, `/app/detective`, `/app/shop`, `/app/missions`, `/app/rewards`) dialihkan lembut.

## Prinsip tata letak
1. **Satu pertanyaan per layar.** Portal hanya bertanya "mau ke mana?" (5 kartu besar, Kas paling lebar karena paling sering dipakai).
2. **Menu mengikuti ruang.** Sidebar desktop dan bilah bawah ponsel hanya berisi halaman ruang itu + jalan pulang "Semua Ruang" + aksi utama (Catat Kas / Tulis Cerita).
3. **Aksi utama selalu satu sentuhan.** Tombol hijau Catat Kas ada di Portal, sidebar, dan tengah bilah bawah.
4. **Tidak ada panel kanan.** Isi lama (pet, inspektur, dompet poin) pindah ke halaman yang relevan; HUD atas tetap menampilkan streak dan poin.
5. **Lencana hanya bila perlu**: notifikasi, hadiah misi siap klaim, status "belum dicatat".

### Jurnal Kas (urutan = alur pakai)
Target Bulananku (ubah sendiri) → Kalkulasi Otomatis Mingguan & Bulanan → Ringkasan Kas (tab Hari | Minggu | Bulan)
→ Cocokkan Saldo Nyata → Kalender & Rekap Kas → Detektif Kas (dilipat).

### Chat — hierarki gelembung
1. **Nama** (besar, warna gelap identitas) · 2. **lencana peran + gelar** · 3. **isi pesan** (15px) · 4. **jam** (kecil, redup).
Tiap anggota punya satu warna tetap (urutan ID akun, 12 palet; kontras nama ≥ 4,5:1, isi ≥ 7:1, diuji otomatis).
Pesan beruntun (< 5 menit) digabung: avatar dan nama hanya di pesan pertama.

## Aturan catat tanggal lampau
- Tanggal boleh sampai 120 hari ke belakang; tanggal depan/di luar batas otomatis menjadi hari ini.
- Catatan lampau **tetap dihitung sebagai uang** (pada siklus/bulan tanggalnya), tetapi: **0 poin, 0 XP, tidak menyentuh streak, misi, medali, dan tidak menggeser Hari ke-N di Peta Jalur** (bertanda `backdated: true`).
- Boleh diedit/dihapus hanya pada hari pembuatannya (untuk membetulkan salah ketik), setelah itu terkunci.
- Wallet hanya terpotong bila tanggalnya jatuh di siklus berjalan.

## Target mandiri
Pemilik akun mengubah `monthlyBudget` dan `mandatorySavingsTarget` sendiri (bulan ini / bulan depan). Tanggal siklus dan kebijakan
sisa uang tetap hak Supervisor. Ditegakkan di klien dan di server (migrasi `008_v5_7_self_budget_targets.sql`).

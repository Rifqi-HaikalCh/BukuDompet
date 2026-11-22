-- ============================================================
-- BukuDompet — RESET SEMUA AKTIVITAS PENGGUNA (V6.1, sesuai migrasi 001–011)
--
-- JALANKAN MANUAL di Supabase > SQL Editor. TIDAK BISA DIBATALKAN setelah COMMIT.
-- (Berkas ini sengaja TIDAK berada di folder migrations supaya tidak pernah jalan otomatis.)
--
-- Yang DIHAPUS / DI-NOL-KAN:
--   * semua catatan kas, dompet, celengan, impian, tutup buku, rekonsiliasi, pinjaman celengan, pengajuan dana
--   * kategori buatan pengguna (category_sets)
--   * semua cerita, permainan (level, sesi, batas main), misi, medali, klaim hadiah
--   * semua postingan keluarga, chat, pengingat, penukaran poin, dan data tersimpan lain (kv, user_state)
--   * kemajuan tiap akun: XP, level, Poin, streak, fase Pet, koleksi Pet, aksesoris, gelar, peti peta
--
-- Yang TETAP ADA:
--   * akun (username, nama tampilan, peran, PIN, status aktif/nonaktif)
--   * penugasan Supervisor -> anak
--   * pengaturan anggaran (budget_configs) beserta target bulanan & tabungan wajib di profil
--   * jejak tindakan Admin (admin_audit)
--
-- Setelah reset, profil sama persis dengan akun baru di aplikasi (buildRealProfile):
--   User & Anak SD mulai dengan 500 Poin, topi jerami + kaos polos nyaman, 1 pelindung streak.
--   Streak 0 dengan tanggal catat terakhir = kemarin, jadi catatan pertama langsung menjadi streak 1.
--
-- KENAPA TIDAK MEMAKAI "DELETE/TRUNCATE sync_docs":
--   Tiap perangkat menyimpan salinan datanya sendiri. Kalau baris di server dihapus begitu saja (atau
--   `epoch` diganti), perangkat menganggap server kosong lalu MENGIRIM ULANG seluruh data lamanya.
--   Karena itu skrip ini menandai dokumen sebagai "terhapus" (batu nisan) dengan nomor urut baru:
--   saat perangkat tersambung, penghapusan ikut turun dan data lama di perangkat ikut bersih.
--   JANGAN mengubah nilai `epoch` di tabel sync_meta.
--
-- SESUDAH MENJALANKAN: minta semua pengguna membuka aplikasi sekali dalam keadaan online.
-- ============================================================

BEGIN;
SET LOCAL search_path = public, extensions;
-- Kunci yang sama dengan fungsi tulis aplikasi, supaya tidak ada sinkronisasi yang menyelip di tengah.
SELECT pg_advisory_xact_lock(7305001);

-- ------------------------------------------------------------
-- 0. SEBELUM: jumlah dokumen aktif per koleksi (untuk dicatat)
-- ------------------------------------------------------------
SELECT collection, count(*) AS dokumen_aktif
  FROM sync_docs WHERE NOT deleted GROUP BY collection ORDER BY collection;

-- ------------------------------------------------------------
-- 1. AKTIVITAS: tandai terhapus semua dokumen selain profil, penugasan, dan pengaturan anggaran
--    (updated_by = NULL supaya penjaga app_guard_v56/v58/v59/v60 tidak ikut memeriksa)
-- ------------------------------------------------------------
UPDATE sync_docs
   SET deleted    = TRUE,
       data       = '{}'::jsonb,
       rev        = rev + 1,
       seq        = nextval('sync_seq'),
       updated_by = NULL,
       updated_at = now()
 WHERE collection NOT IN ('profiles', 'assignments', 'budget_configs')
   AND NOT deleted;

-- Pengaturan anggaran milik akun yang sudah tidak ada ikut dibersihkan.
UPDATE sync_docs d
   SET deleted = TRUE, data = '{}'::jsonb, rev = rev + 1, seq = nextval('sync_seq'),
       updated_by = NULL, updated_at = now()
 WHERE d.collection = 'budget_configs' AND NOT d.deleted
   AND NOT EXISTS (SELECT 1 FROM profiles p WHERE p.id::text = d.data->>'userId');

-- ------------------------------------------------------------
-- 2. PROFIL: semua akun kembali ke keadaan "akun baru"
--    Anggaran & target tabungan bulanan dipertahankan (itu pengaturan, bukan aktivitas);
--    bila belum pernah diisi, dipakai bawaan aplikasi (anak SD 150.000, lainnya 1.500.000; tabungan 20%).
-- ------------------------------------------------------------
WITH today AS (
  SELECT to_char((now() AT TIME ZONE 'Asia/Jakarta')::date, 'YYYY-MM-DD')     AS d,
         to_char((now() AT TIME ZONE 'Asia/Jakarta')::date - 1, 'YYYY-MM-DD') AS yesterday
),
src AS (
  SELECT p.id, p.username, p.display_name, p.role, p.is_active,
         (p.role IN ('user', 'schoolchild')) AS is_player,
         coalesce(NULLIF(old.data->>'monthly_budget_target', '')::numeric,
                  CASE WHEN p.role = 'schoolchild' THEN 150000 ELSE 1500000 END) AS budget,
         NULLIF(old.data->>'monthly_saving_target', '')::numeric AS saving
    FROM profiles p
    LEFT JOIN sync_docs old
           ON old.collection = 'profiles' AND old.id = p.id::text AND NOT old.deleted
)
INSERT INTO sync_docs (collection, id, owner_id, data, rev, seq, deleted, updated_by, updated_at)
SELECT 'profiles', s.id::text, s.id,
       jsonb_build_object(
         'id', s.id,
         'username', s.username,
         'display_name', s.display_name,
         'role', s.role,
         'isActive', s.is_active,
         'createdAt', t.d,
         'avatar_theme', CASE s.role WHEN 'admin' THEN 'mochi-boss'
                                     WHEN 'supervisor' THEN 'mochi-parent'
                                     ELSE 'mochi-cat' END,
         'xp', 0,
         'level', 1,
         'currentStage', 1,
         'stageXp', 0,
         'stageRecordedDays', 0,
         'petCustomName', 'Mochi',
         'activeSpecies', 'chubby_cat',
         'unlockedSpecies', jsonb_build_array('chubby_cat'),
         'ownedPets', jsonb_build_object('chubby_cat', jsonb_build_object(
             'species', 'chubby_cat', 'customName', 'Mochi', 'currentStage', 1,
             'stageXp', 0, 'stageRecordedDays', 0, 'unlockedAt', t.d)),
         'ownedAccessories', CASE WHEN s.is_player THEN jsonb_build_array('head_straw_hat', 'outfit_tee')
                                  ELSE '[]'::jsonb END,
         'equippedAccessories', '{}'::jsonb,
         'claimedPathMilestones', '[]'::jsonb,
         'supervisorCheers', '[]'::jsonb,
         'points_balance', CASE WHEN s.is_player THEN 500 ELSE 0 END,
         'lifetime_points', CASE WHEN s.is_player THEN 500 ELSE 0 END,
         'current_streak', 0,
         'longest_streak', 0,
         'streak_freeze_count', CASE WHEN s.is_player THEN 1 ELSE 0 END,
         'last_recorded_date', t.yesterday,
         'monthly_budget_target', s.budget,
         'monthly_saving_target', coalesce(s.saving, round(s.budget * 0.2))
       ),
       1, nextval('sync_seq'), FALSE, NULL, now()
  FROM src s CROSS JOIN today t
ON CONFLICT (collection, id) DO UPDATE
   SET owner_id   = EXCLUDED.owner_id,
       data       = EXCLUDED.data,
       rev        = sync_docs.rev + 1,
       seq        = nextval('sync_seq'),
       deleted    = FALSE,
       updated_by = NULL,
       updated_at = now();

-- Dokumen profil yatim (akunnya sudah tidak ada di tabel akun): ikut ditandai terhapus.
UPDATE sync_docs d
   SET deleted = TRUE, data = '{}'::jsonb, rev = rev + 1, seq = nextval('sync_seq'),
       updated_by = NULL, updated_at = now()
 WHERE d.collection = 'profiles' AND NOT d.deleted
   AND NOT EXISTS (SELECT 1 FROM profiles p WHERE p.id::text = d.id);

-- ------------------------------------------------------------
-- 3. TABEL AKUN: kolom kemajuan lama (sudah tidak dipakai aplikasi, dirapikan agar konsisten)
--    PIN, username, peran, status aktif, dan versi sesi TIDAK disentuh.
-- ------------------------------------------------------------
UPDATE profiles
   SET xp = 0, level = 1, current_stage = 1, stage_xp = 0, stage_recorded_days = 0,
       pet_custom_name = 'Mochi', active_species = 'chubby_cat',
       unlocked_species = ARRAY['chubby_cat'], owned_pets = '{}'::jsonb,
       owned_accessories = ARRAY['head_straw_hat'], equipped_accessories = '{}'::jsonb,
       points_balance = 0, lifetime_points = 0, current_streak = 0, longest_streak = 0,
       streak_freeze_count = 1, last_recorded_date = NULL,
       failed_attempts = 0, locked_until = NULL;

-- ------------------------------------------------------------
-- 4. TABEL LAMA (sebelum V5.5): dikosongkan bila masih ada
-- ------------------------------------------------------------
DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['transaction_items', 'transactions', 'user_missions', 'user_badges',
                           'point_redemptions', 'daily_stories', 'savings_goals', 'arcade_plays',
                           'family_feed_posts', 'family_chat_messages'] LOOP
    IF to_regclass('public.' || t) IS NOT NULL THEN
      EXECUTE format('TRUNCATE TABLE public.%I CASCADE', t);
    END IF;
  END LOOP;
END $$;

-- ------------------------------------------------------------
-- 5. CATATAN di jejak Admin
-- ------------------------------------------------------------
INSERT INTO admin_audit (actor, action, target, detail)
VALUES (NULL, 'reset_all_activity', NULL,
        jsonb_build_object('via', 'sql_editor', 'accounts', (SELECT count(*) FROM profiles)));

-- ------------------------------------------------------------
-- 6. SESUDAH: periksa hasilnya SEBELUM commit
--    Harapan: hanya 'profiles' (= jumlah akun), 'assignments', dan 'budget_configs' yang masih punya dokumen aktif.
-- ------------------------------------------------------------
SELECT collection,
       count(*) FILTER (WHERE NOT deleted) AS dokumen_aktif,
       count(*) FILTER (WHERE deleted)     AS batu_nisan
  FROM sync_docs GROUP BY collection ORDER BY collection;

SELECT p.username, p.role, p.is_active,
       d.data->>'xp'             AS xp,
       d.data->>'points_balance' AS poin,
       d.data->>'currentStage'   AS fase_pet,
       d.data->>'current_streak' AS streak
  FROM profiles p
  LEFT JOIN sync_docs d ON d.collection = 'profiles' AND d.id = p.id::text
 ORDER BY p.role, p.username;

-- Bila hasil di atas sudah benar, biarkan COMMIT. Bila ragu, ganti COMMIT menjadi ROLLBACK lalu jalankan ulang.
COMMIT;

-- ============================================================
-- OPSIONAL (jalankan TERPISAH, hanya bila akun selain Admin juga mau dihapus total):
--
-- BEGIN;
-- SELECT pg_advisory_xact_lock(7305001);
-- UPDATE sync_docs SET deleted = TRUE, data = '{}'::jsonb, rev = rev + 1, seq = nextval('sync_seq'),
--        updated_by = NULL, updated_at = now()
--  WHERE NOT deleted
--    AND (collection = 'assignments'
--         OR (collection = 'profiles' AND id IN (SELECT id::text FROM profiles WHERE role <> 'admin')));
-- DELETE FROM supervisor_assignments;
-- DELETE FROM profiles WHERE role <> 'admin';
-- COMMIT;
-- ============================================================

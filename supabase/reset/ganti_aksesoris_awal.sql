-- ============================================================
-- BukuDompet — GANTI AKSESORIS AWAL: "Kamar Polos Hangat" -> "Kaos Polos Nyaman"
--
-- JALANKAN MANUAL di Supabase > SQL Editor (sekali saja; aman bila diulang).
-- Untuk akun User dan Anak SD:
--   * latar "Kamar Polos Hangat" (bg_warm_room) dihapus dari koleksi aksesoris,
--     dan dilepas bila sedang dipakai;
--   * "Kaos Polos Nyaman" (outfit_tee) ditambahkan bila belum punya.
-- Catatan: latar kamar tetap ada di toko dan bisa dibeli dengan Poin.
-- ============================================================

BEGIN;
SET LOCAL search_path = public, extensions;
SELECT pg_advisory_xact_lock(7305001);

UPDATE sync_docs d
   SET data = jsonb_set(
                jsonb_set(d.data, '{ownedAccessories}',
                  coalesce((SELECT jsonb_agg(e) FROM jsonb_array_elements(d.data->'ownedAccessories') e
                             WHERE e <> to_jsonb('bg_warm_room'::text)), '[]'::jsonb)
                  || CASE WHEN d.data->'ownedAccessories' ? 'outfit_tee' THEN '[]'::jsonb
                          ELSE '["outfit_tee"]'::jsonb END),
                '{equippedAccessories}',
                CASE WHEN d.data->'equippedAccessories'->>'background' = 'bg_warm_room'
                     THEN (d.data->'equippedAccessories') - 'background'
                     ELSE coalesce(d.data->'equippedAccessories', '{}'::jsonb) END),
       rev        = d.rev + 1,
       seq        = nextval('sync_seq'),
       updated_by = NULL,
       updated_at = now()
 WHERE d.collection = 'profiles' AND NOT d.deleted
   AND d.data->>'role' IN ('user', 'schoolchild')
   AND jsonb_typeof(d.data->'ownedAccessories') = 'array'
   AND d.data->'ownedAccessories' ? 'bg_warm_room';

-- PERIKSA: tidak boleh ada lagi pemain yang memiliki bg_warm_room.
SELECT d.data->>'username' AS akun, d.data->>'role' AS peran,
       d.data->'ownedAccessories' AS aksesoris, d.data->'equippedAccessories' AS dipakai
  FROM sync_docs d
 WHERE d.collection = 'profiles' AND NOT d.deleted AND d.data->>'role' IN ('user', 'schoolchild')
 ORDER BY 1;

COMMIT;

-- ============================================================
-- BukuDompet V5.8 — Kategori kas milik pengguna + kategori terhubung ke dompet
-- Jalankan SETELAH 008. Aman dijalankan ulang (idempoten). Tempel utuh di Supabase → SQL Editor → Run.
--
-- Yang berubah:
--   1. Koleksi baru `category_sets` (satu dokumen `cs-<userId>` per pengguna):
--        { userId, custom: [{ name, kind: "expense"|"income", group?, color, createdAt }], hidden: [nama bawaan], updatedAt }
--      Pengguna boleh menambah kategori sendiri (maks. 20) dan menyembunyikan kategori bawaan.
--      Hanya pemilik akun (atau Admin) yang boleh menulis; Supervisor bisa melihat (scope private).
--   2. Dokumen `sub_wallets` boleh punya `incomeCategories` (kategori pemasukan yang otomatis dibagikan ke dompet itu).
--   3. Penjaga server baru `app_guard_v58`:
--        • category_sets: wajib milik sendiri, bentuk data rapi, nama 1–24 huruf, tidak kembar, maks. 20 buatan.
--        • sub_wallets  : `categories` & `incomeCategories` harus daftar teks tanpa nama kembar.
--      Aturan "satu kategori hanya di satu dompet" antar-dokumen ditegakkan di aplikasi (pemindahan kategori
--      mengubah dua dompet sekaligus, dan urutan kirimnya tidak dijamin). Kueri cek di bagian 4 untuk audit.
--
-- Catatan transaksi tidak berubah bentuknya. Field baru opsional (`receiptGroupId` untuk struk yang dipecah per
-- kategori) tersimpan di JSON `sync_docs` seperti biasa.
-- ============================================================

-- ------------------------------------------------------------
-- 1. KOLEKSI BARU
-- ------------------------------------------------------------
INSERT INTO sync_collections (name, scope, write_policy, owner_kind, owner_key) VALUES
  ('category_sets', 'private', 'owner', 'field', 'userId')
ON CONFLICT (name) DO UPDATE
  SET scope = EXCLUDED.scope, write_policy = EXCLUDED.write_policy,
      owner_kind = EXCLUDED.owner_kind, owner_key = EXCLUDED.owner_key;

-- ------------------------------------------------------------
-- 2. PENJAGA V5.8
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION app_guard_v58()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  actor     profiles;
  is_admin  BOOLEAN;
  v_custom  JSONB;
  v_hidden  JSONB;
  v_item    JSONB;
  v_name    TEXT;
  v_names   TEXT[] := ARRAY[]::TEXT[];
  v_field   TEXT;
  v_list    JSONB;
BEGIN
  IF NEW.deleted THEN RETURN NEW; END IF;
  IF NEW.updated_by IS NULL THEN RETURN NEW; END IF;   -- migrasi / operator DB
  SELECT * INTO actor FROM profiles WHERE id = NEW.updated_by;
  is_admin := FOUND AND actor.role = 'admin';

  -- ── Kategori milik pengguna ─────────────────────────────────────────────────────
  IF NEW.collection = 'category_sets' THEN
    IF NOT is_admin AND (NEW.owner_id IS DISTINCT FROM actor.id OR NEW.data->>'userId' IS DISTINCT FROM actor.id::text) THEN
      RAISE EXCEPTION 'OWNER_ONLY: kategori hanya dapat diatur pemilik akun';
    END IF;
    IF NEW.id IS DISTINCT FROM 'cs-' || (NEW.data->>'userId') THEN
      RAISE EXCEPTION 'INVALID: id dokumen kategori harus cs-<userId>';
    END IF;

    v_custom := coalesce(NEW.data->'custom', '[]'::jsonb);
    v_hidden := coalesce(NEW.data->'hidden', '[]'::jsonb);
    IF jsonb_typeof(v_custom) <> 'array' OR jsonb_typeof(v_hidden) <> 'array' THEN
      RAISE EXCEPTION 'INVALID: custom dan hidden harus berupa daftar';
    END IF;
    IF jsonb_array_length(v_custom) > 20 THEN
      RAISE EXCEPTION 'INVALID: kategori buatan sendiri maksimal 20';
    END IF;
    IF jsonb_array_length(v_hidden) > 40 THEN
      RAISE EXCEPTION 'INVALID: daftar kategori tersembunyi terlalu panjang';
    END IF;

    FOR v_item IN SELECT * FROM jsonb_array_elements(v_custom) LOOP
      v_name := btrim(coalesce(v_item->>'name', ''));
      IF v_name = '' OR char_length(v_name) > 24 THEN
        RAISE EXCEPTION 'INVALID: nama kategori harus 1-24 huruf';
      END IF;
      IF coalesce(v_item->>'kind', '') NOT IN ('expense', 'income') THEN
        RAISE EXCEPTION 'INVALID: jenis kategori harus expense atau income';
      END IF;
      IF v_item->>'kind' = 'expense' AND coalesce(v_item->>'group', 'want') NOT IN ('need', 'want') THEN
        RAISE EXCEPTION 'INVALID: kelompok kategori pengeluaran harus need atau want';
      END IF;
      IF lower(v_name) = ANY (v_names) THEN
        RAISE EXCEPTION 'INVALID: nama kategori "%" kembar', v_name;
      END IF;
      v_names := v_names || lower(v_name);
    END LOOP;
  END IF;

  -- ── Daftar kategori di dompet ───────────────────────────────────────────────────
  IF NEW.collection = 'sub_wallets' THEN
    FOREACH v_field IN ARRAY ARRAY['categories', 'incomeCategories'] LOOP
      v_list := NEW.data->v_field;
      CONTINUE WHEN v_list IS NULL OR jsonb_typeof(v_list) = 'null';
      IF jsonb_typeof(v_list) <> 'array' THEN
        RAISE EXCEPTION 'INVALID: % harus berupa daftar', v_field;
      END IF;
      IF EXISTS (SELECT 1 FROM jsonb_array_elements(v_list) e WHERE jsonb_typeof(e) <> 'string') THEN
        RAISE EXCEPTION 'INVALID: % harus berisi nama kategori', v_field;
      END IF;
      IF (SELECT count(*) FROM jsonb_array_elements_text(v_list)) <> (SELECT count(DISTINCT x) FROM jsonb_array_elements_text(v_list) x) THEN
        RAISE EXCEPTION 'INVALID: % berisi kategori kembar', v_field;
      END IF;
    END LOOP;
  END IF;

  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS sync_docs_guard_v58 ON sync_docs;
CREATE TRIGGER sync_docs_guard_v58
  BEFORE INSERT OR UPDATE ON sync_docs
  FOR EACH ROW
  WHEN (NEW.collection IN ('category_sets', 'sub_wallets'))
  EXECUTE FUNCTION app_guard_v58();

REVOKE ALL ON FUNCTION app_guard_v58() FROM PUBLIC, anon, authenticated;

-- ------------------------------------------------------------
-- 3. VERSI SKEMA
-- ------------------------------------------------------------
INSERT INTO sync_meta (key, value) VALUES ('schema_version', '5.8')
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;

NOTIFY pgrst, 'reload schema';

-- ------------------------------------------------------------
-- 4. (OPSIONAL) AUDIT: kategori yang terpasang di lebih dari satu dompet milik orang yang sama.
--    Hasil kosong = rapi. Jalankan terpisah kapan saja; tidak mengubah data.
-- ------------------------------------------------------------
-- SELECT d.owner_id, f.field, c.cat, array_agg(d.data->>'name') AS dompet
-- FROM sync_docs d
-- CROSS JOIN LATERAL (VALUES ('categories'), ('incomeCategories')) f(field)
-- CROSS JOIN LATERAL jsonb_array_elements_text(coalesce(d.data->f.field, '[]'::jsonb)) c(cat)
-- WHERE d.collection = 'sub_wallets' AND NOT d.deleted AND coalesce((d.data->>'archived')::boolean, false) = false
-- GROUP BY d.owner_id, f.field, c.cat
-- HAVING count(*) > 1;

-- ============================================================
-- BukuDompet V5.9 — Ikon kategori, asal dana celengan, dan alur dana kebutuhan darurat
-- Jalankan SETELAH 009. Aman dijalankan ulang (idempoten). Tempel utuh di Supabase → SQL Editor → Run.
--
-- Yang berubah:
--   1. `category_sets` boleh punya `icons`: { "<nama kategori>": "c:<ikon>" | "g:<ikon>" } (maks. 60).
--   2. Setoran celengan pengguna kas (transaksi `type: "saving"`) boleh membawa `walletId` (uang diambil dari
--      saldo dompet itu) dan `goalId` (celengan tujuan). Tanpa `walletId` = diambil dari jatah tabungan bulan ini.
--      Penjaga memastikan dompet asal milik orang yang sama dan bukan Brankas / dompet darurat.
--   3. `grant_requests.category` kini memakai kategori pengeluaran milik pengguna (mis. "Kebutuhan Kuliah").
--      Belanja berkategori itu dibayar dari dompet darurat selama dananya cukup. Karena itu kategorinya
--      dikunci setelah pengajuan diputuskan Supervisor.
--
-- Bentuk tabel tidak berubah: semua field baru tersimpan di JSON `sync_docs`.
-- ============================================================

CREATE OR REPLACE FUNCTION app_guard_v59()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  actor     profiles;
  is_admin  BOOLEAN;
  v_icons   JSONB;
  v_key     TEXT;
  v_val     JSONB;
  v_wallet  JSONB;
  old_data  JSONB;
  old_live  BOOLEAN := FALSE;
BEGIN
  IF NEW.deleted THEN RETURN NEW; END IF;
  IF NEW.updated_by IS NULL THEN RETURN NEW; END IF;   -- migrasi / operator DB
  SELECT * INTO actor FROM profiles WHERE id = NEW.updated_by;
  is_admin := FOUND AND actor.role = 'admin';
  IF TG_OP = 'UPDATE' THEN
    old_data := OLD.data;
    old_live := NOT OLD.deleted;
  END IF;

  -- ── 1. Ikon kategori ─────────────────────────────────────────────────────────────
  IF NEW.collection = 'category_sets' THEN
    v_icons := NEW.data->'icons';
    IF v_icons IS NOT NULL AND jsonb_typeof(v_icons) <> 'null' THEN
      IF jsonb_typeof(v_icons) <> 'object' THEN
        RAISE EXCEPTION 'INVALID: icons harus berupa objek nama → ikon';
      END IF;
      IF (SELECT count(*) FROM jsonb_object_keys(v_icons)) > 60 THEN
        RAISE EXCEPTION 'INVALID: ikon kategori maksimal 60';
      END IF;
      FOR v_key, v_val IN SELECT * FROM jsonb_each(v_icons) LOOP
        IF btrim(v_key) = '' OR char_length(v_key) > 24 THEN
          RAISE EXCEPTION 'INVALID: nama kategori pada ikon harus 1-24 huruf';
        END IF;
        IF jsonb_typeof(v_val) <> 'string' OR (v_val #>> '{}') !~ '^[cg]:[a-z0-9_]{1,30}$' THEN
          RAISE EXCEPTION 'INVALID: kode ikon "%" tidak dikenal', v_val #>> '{}';
        END IF;
      END LOOP;
    END IF;
  END IF;

  -- ── 2. Asal dana setoran celengan ────────────────────────────────────────────────
  IF NEW.collection = 'transactions' AND NEW.data->>'type' = 'saving' THEN
    IF NEW.data ? 'goalId' AND (jsonb_typeof(NEW.data->'goalId') <> 'string' OR char_length(NEW.data->>'goalId') > 80) THEN
      RAISE EXCEPTION 'INVALID: goalId tidak valid';
    END IF;
    IF coalesce(NEW.data->>'walletId', '') <> '' THEN
      SELECT d.data INTO v_wallet FROM sync_docs d
       WHERE d.collection = 'sub_wallets' AND d.id = NEW.data->>'walletId' AND NOT d.deleted;
      IF v_wallet IS NULL THEN
        RAISE EXCEPTION 'INVALID: dompet asal tabungan tidak ditemukan';
      END IF;
      IF v_wallet->>'userId' IS DISTINCT FROM NEW.data->>'user_id' THEN
        RAISE EXCEPTION 'INVALID: dompet asal tabungan harus milik pemilik catatan';
      END IF;
      IF v_wallet->>'type' IN ('savings', 'grant') THEN
        RAISE EXCEPTION 'INVALID: tabungan tidak bisa diambil dari Brankas atau dana darurat';
      END IF;
    END IF;
  END IF;

  -- ── 3. Kategori pengajuan darurat ────────────────────────────────────────────────
  IF NEW.collection = 'grant_requests' AND NOT is_admin THEN
    IF btrim(coalesce(NEW.data->>'category', '')) = '' OR char_length(NEW.data->>'category') > 40 THEN
      RAISE EXCEPTION 'INVALID: kategori pengajuan harus 1-40 huruf';
    END IF;
    IF old_live AND coalesce(old_data->>'status', 'pending') <> 'pending'
       AND NEW.data->>'category' IS DISTINCT FROM old_data->>'category' THEN
      RAISE EXCEPTION 'LOCKED: kategori pengajuan yang sudah diputuskan tidak boleh diubah';
    END IF;
  END IF;

  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS sync_docs_guard_v59 ON sync_docs;
CREATE TRIGGER sync_docs_guard_v59
  BEFORE INSERT OR UPDATE ON sync_docs
  FOR EACH ROW
  WHEN (NEW.collection IN ('category_sets', 'transactions', 'grant_requests'))
  EXECUTE FUNCTION app_guard_v59();

REVOKE ALL ON FUNCTION app_guard_v59() FROM PUBLIC, anon, authenticated;

INSERT INTO sync_meta (key, value) VALUES ('schema_version', '5.9')
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;

NOTIFY pgrst, 'reload schema';

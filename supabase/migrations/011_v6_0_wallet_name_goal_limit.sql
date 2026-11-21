-- ============================================================
-- BukuDompet V6.0 — Nama dompet bisa diganti & batas rak celengan
-- Jalankan SETELAH 010. Aman dijalankan ulang (idempoten). Tempel utuh di Supabase → SQL Editor → Run.
--
-- Yang berubah:
--   1. Pengguna kas kini bisa mengganti NAMA dompetnya (Atur Dompet). Penjaga memastikan nama tidak kosong dan
--      paling panjang 40 huruf (sama dengan batas saat membuka dompet). Dompet dana darurat (nama mengikuti judul
--      pengajuan) boleh sampai 120 huruf.
--   2. Rak Celengan menampung maksimal 8 celengan impian per orang. Penjaga menolak celengan ke-9
--      (celengan lama yang sudah ada tetap aman; hanya pembuatan baru yang dicek).
--
-- Bentuk tabel tidak berubah: semua field tersimpan di JSON `sync_docs`.
-- ============================================================

CREATE OR REPLACE FUNCTION app_guard_v60()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  v_name  TEXT;
  v_owner TEXT;
  v_count INTEGER;
  is_new  BOOLEAN;
BEGIN
  IF NEW.deleted THEN RETURN NEW; END IF;
  IF NEW.updated_by IS NULL THEN RETURN NEW; END IF;   -- migrasi / operator DB

  -- ── 1. Nama dompet ───────────────────────────────────────────────────────────────
  IF NEW.collection = 'sub_wallets' THEN
    v_name := btrim(coalesce(NEW.data->>'name', ''));
    IF v_name = '' THEN
      RAISE EXCEPTION 'INVALID: nama dompet tidak boleh kosong';
    END IF;
    IF char_length(v_name) > (CASE WHEN NEW.data->>'type' = 'grant' THEN 120 ELSE 40 END) THEN
      RAISE EXCEPTION 'INVALID: nama dompet terlalu panjang (maksimal 40 huruf)';
    END IF;
  END IF;

  -- ── 2. Batas rak celengan ────────────────────────────────────────────────────────
  IF NEW.collection = 'goals' THEN
    IF TG_OP = 'INSERT' THEN
      is_new := TRUE;
    ELSE
      is_new := OLD.deleted;
    END IF;
    IF is_new THEN
      v_owner := NEW.data->>'userId';
      SELECT count(*) INTO v_count FROM sync_docs d
       WHERE d.collection = 'goals' AND NOT d.deleted AND d.id <> NEW.id AND d.data->>'userId' = v_owner;
      IF v_count >= 8 THEN
        RAISE EXCEPTION 'LIMIT: rak celengan sudah penuh (maksimal 8 celengan)';
      END IF;
    END IF;
  END IF;

  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS sync_docs_guard_v60 ON sync_docs;
CREATE TRIGGER sync_docs_guard_v60
  BEFORE INSERT OR UPDATE ON sync_docs
  FOR EACH ROW
  WHEN (NEW.collection IN ('sub_wallets', 'goals'))
  EXECUTE FUNCTION app_guard_v60();

REVOKE ALL ON FUNCTION app_guard_v60() FROM PUBLIC, anon, authenticated;

INSERT INTO sync_meta (key, value) VALUES ('schema_version', '6.0')
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;

NOTIFY pgrst, 'reload schema';

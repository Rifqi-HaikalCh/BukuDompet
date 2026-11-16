-- ============================================================
-- BukuDompet V5.7 — Anggaran & target tabungan bisa diatur sendiri oleh pengguna (role "user")
-- Jalankan SETELAH 007. Aman dijalankan ulang (idempoten). Tempel utuh di Supabase → SQL Editor → Run.
--
-- Yang berubah (hanya SATU hal di database):
--   Penjaga `app_guard_v56` untuk koleksi `budget_configs`.
--     SEBELUMNYA : hanya Supervisor/Admin yang boleh menulis anggaran.
--     SEKARANG   : pemilik akun (anak/user) boleh mengubah `monthlyBudget` dan `mandatorySavingsTarget`
--                  miliknya sendiri. Hak yang TETAP milik Supervisor/Admin:
--                    • `cycleStartDay` (tanggal mulai siklus)
--                    • `rolloverPolicy` (kebijakan sisa uang akhir bulan)
--                    • menulis anggaran milik akun lain
--                  Server juga menolak nilai tidak masuk akal (anggaran <= 0, tabungan wajib < 0
--                  atau >= anggaran).
--
-- Fitur lain di V5.7 (catat kas tanggal lampau, skin dompet/celengan, menu baru) disimpan sebagai
-- dokumen JSON biasa di tabel `sync_docs`, jadi TIDAK butuh perubahan skema lain.
-- ============================================================

CREATE OR REPLACE FUNCTION app_guard_v56()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  actor      profiles;
  is_staff   BOOLEAN;
  old_data   JSONB := '{}'::jsonb;
  old_live   BOOLEAN := FALSE;
  v_budget   NUMERIC;
  v_saving   NUMERIC;
BEGIN
  IF NEW.updated_by IS NULL THEN RETURN NEW; END IF;
  SELECT * INTO actor FROM profiles WHERE id = NEW.updated_by;
  is_staff := FOUND AND actor.role IN ('admin', 'supervisor');

  IF TG_OP = 'UPDATE' AND NOT OLD.deleted THEN
    old_data := OLD.data;
    old_live := TRUE;
  END IF;

  -- ── Anggaran & target tabungan wajib ─────────────────────────────────────────────
  IF NEW.collection = 'budget_configs' AND NOT NEW.deleted AND NOT is_staff THEN
    -- (a) hanya dokumen milik sendiri
    IF NEW.owner_id IS DISTINCT FROM actor.id OR NEW.data->>'userId' IS DISTINCT FROM actor.id::text THEN
      RAISE EXCEPTION 'OWNER_ONLY: anggaran hanya dapat diubah pemilik akun atau Supervisor-nya';
    END IF;
    -- (b) tanggal siklus & kebijakan sisa uang tetap hak Supervisor
    --     (dokumen pertama yang dibuat pengguna harus memakai bawaan: tanggal 1 + "split_choice")
    IF coalesce(NULLIF(NEW.data->>'cycleStartDay', '')::int, 1)
         IS DISTINCT FROM coalesce(NULLIF(old_data->>'cycleStartDay', '')::int, 1)
       OR coalesce(NULLIF(NEW.data->>'rolloverPolicy', ''), 'split_choice')
         IS DISTINCT FROM coalesce(NULLIF(old_data->>'rolloverPolicy', ''), 'split_choice') THEN
      RAISE EXCEPTION 'SUPERVISOR_ONLY: tanggal siklus dan kebijakan sisa uang hanya dapat diubah Supervisor';
    END IF;
    -- (c) nilai harus masuk akal
    v_budget := NULLIF(NEW.data->>'monthlyBudget', '')::numeric;
    v_saving := NULLIF(NEW.data->>'mandatorySavingsTarget', '')::numeric;
    IF v_budget IS NULL OR v_saving IS NULL OR v_budget <= 0 OR v_saving < 0 OR v_saving >= v_budget THEN
      RAISE EXCEPTION 'INVALID: anggaran harus > 0 dan tabungan wajib harus >= 0 serta lebih kecil dari anggaran';
    END IF;
  END IF;

  -- ── Dompet anak diatur anak itu sendiri (V5.6.1, tidak berubah) ──────────────────
  IF NEW.collection = 'sub_wallets' AND actor.role = 'supervisor'
     AND NEW.owner_id IS DISTINCT FROM actor.id
     AND coalesce(NULLIF(NEW.data->>'type', ''), old_data->>'type', '') <> 'grant' THEN
    RAISE EXCEPTION 'OWNER_ONLY: dompet hanya dapat diatur pemiliknya';
  END IF;

  -- ── Transaksi (tidak berubah) ────────────────────────────────────────────────────
  IF NEW.collection = 'transactions' AND NOT NEW.deleted THEN
    IF NOT is_staff THEN
      IF NEW.data->>'createdByRole' = 'supervisor' THEN
        RAISE EXCEPTION 'SUPERVISOR_ONLY: catatan Supervisor tidak boleh dibuat oleh akun lain';
      END IF;
      IF NEW.data->>'verificationStatus' = 'verified'
         AND (NOT old_live OR old_data->>'verificationStatus' IS DISTINCT FROM 'verified') THEN
        RAISE EXCEPTION 'SUPERVISOR_ONLY: hanya Supervisor yang dapat memverifikasi pemasukan';
      END IF;
      IF old_live AND old_data->>'verificationStatus' = 'verified'
         AND (NEW.data->'total_amount' IS DISTINCT FROM old_data->'total_amount'
              OR NEW.data->>'type' IS DISTINCT FROM old_data->>'type') THEN
        RAISE EXCEPTION 'LOCKED: pemasukan terverifikasi tidak boleh diubah';
      END IF;
    END IF;
  END IF;

  -- ── Pengajuan kebutuhan darurat (tidak berubah) ──────────────────────────────────
  IF NEW.collection = 'grant_requests' AND NOT NEW.deleted AND NOT is_staff THEN
    IF NEW.data->>'status' IN ('disbursed', 'rejected')
       AND (NOT old_live OR old_data->>'status' IS DISTINCT FROM NEW.data->>'status') THEN
      RAISE EXCEPTION 'SUPERVISOR_ONLY: hanya Supervisor yang dapat memutuskan pengajuan';
    END IF;
    IF old_live AND (NEW.data->'approvedAmount' IS DISTINCT FROM old_data->'approvedAmount'
                     OR NEW.data->'requestedAmount' IS DISTINCT FROM old_data->'requestedAmount')
       AND old_data->>'status' <> 'pending' THEN
      RAISE EXCEPTION 'LOCKED: nominal pengajuan yang sudah diputuskan tidak boleh diubah';
    END IF;
    IF NEW.data->>'status' = 'settled' AND coalesce(old_data->>'status', '') <> 'disbursed'
       AND coalesce(old_data->>'status', '') <> 'settled' THEN
      RAISE EXCEPTION 'INVALID: hanya pengajuan yang sudah dicairkan yang dapat diselesaikan';
    END IF;
  END IF;

  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS sync_docs_guard_v56 ON sync_docs;
CREATE TRIGGER sync_docs_guard_v56
  BEFORE INSERT OR UPDATE ON sync_docs
  FOR EACH ROW
  WHEN (NEW.collection IN ('budget_configs', 'transactions', 'grant_requests', 'sub_wallets'))
  EXECUTE FUNCTION app_guard_v56();

REVOKE ALL ON FUNCTION app_guard_v56() FROM PUBLIC, anon, authenticated;

INSERT INTO sync_meta (key, value) VALUES ('schema_version', '5.7')
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;

NOTIFY pgrst, 'reload schema';

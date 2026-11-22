-- ============================================================
-- BukuDompet — ISI CATATAN KAS TIARA, NOVEMBER 2026 (catatan 6–14 Nov)
--
-- JALANKAN MANUAL di Supabase > SQL Editor, SESUDAH reset_semua_aktivitas.sql.
-- Aman dijalankan ulang: setiap dokumen punya id tetap, jadi tidak akan tercatat dua kali.
--
-- Yang diisi:
--   1. Anggaran Tiara: Rp2.000.000/bulan, diberikan Rp500.000 per minggu.
--      Khusus November: Rp2.250.000 (tambahan untuk study banding ke Bandung).
--      Tabungan wajib Rp0 (belum ditentukan orang tua; ubah di aplikasi bila perlu).
--   2. Dua kategori buatan: "Perlengkapan Harian" dan "Kesehatan".
--   3. Lima dompet + Brankas Tabungan. Yang dibagi ke dompet hanya uang yang SUDAH diterima
--      (Rp1.300.000). Sisa Rp950.000 dari anggaran November dibagi nanti saat uangnya datang.
--      Alokasi November:
--   food       dialokasikan Rp  800.000  terpakai Rp  698.143
--   transport  dialokasikan Rp  120.000  terpakai Rp   89.800
--   bills      dialokasikan Rp  130.000  terpakai Rp  114.260
--   emergency  dialokasikan Rp        0  terpakai Rp        0
--   fun        dialokasikan Rp  250.000  terpakai Rp  200.000
--   4. 29 catatan: 3 pemasukan dan sisanya pengeluaran, satu catatan per kategori per hari,
--      lengkap dengan rincian barang. Ditandai "backdated", jadi tidak memberi poin/XP/streak.
--
-- Pengeluaran per kategori:
--   Makan Pokok          Rp  257.143
--   Perlengkapan Harian  Rp  215.000
--   Belanja/Hiburan      Rp  200.000
--   Tagihan              Rp  114.260
--   Kuliah/Alat Tulis    Rp   96.000
--   Jajan/Cemilan        Rp   94.000
--   Transportasi         Rp   89.800
--   Kopi/Minuman         Rp   24.000
--   Kesehatan            Rp   12.000
--
-- Ringkasan sampai 14 Nov:
--   Uang yang sudah diterima : Rp1.300.000
--   Total pengeluaran        : Rp1.102.203
--   Saldo seharusnya         : Rp197.797
--   Catatan: di catatan Tiara subtotal 10 Nov tertulis Rp334.000, padahal jumlah barangnya Rp329.000.
--   Query ini mengikuti rincian barang. Selisih Rp5.000 bisa dicek lewat "Cocokkan Saldo Nyata".
--
-- Asumsi (ubah bila keliru):
--   * "Saldo Awal 6 Nov Rp500.000" = uang saku minggu ke-1 (Jumat, 6 Nov).
--   * "Uang Jajan di KI 11 Nov Rp500.000" = uang saku minggu ke-2 yang diberikan lebih awal.
--   * "Uang Persiapan ke KI 10 Nov Rp300.000" = uang tambahan study banding.
--   * Siklus anggaran mulai tanggal 1.
-- ============================================================

BEGIN;
SET LOCAL search_path = public, extensions;
SELECT pg_advisory_xact_lock(7305001);

-- ------------------------------------------------------------
-- 0. Cari akun Tiara (harus tepat satu)
-- ------------------------------------------------------------
-- Akun Tiara dicari langsung di tiap langkah (tanpa tabel sementara: SQL Editor Supabase
-- bisa menjalankan tiap perintah di koneksi berbeda, sehingga tabel sementara hilang).

DO $$
DECLARE
  n INT;
  uid TEXT;
BEGIN
  SELECT count(*) INTO n FROM (
  SELECT p.id,
         p.id::text                               AS t,
         left(replace(p.id::text, '-', ''), 8)    AS u8,
         coalesce((SELECT a.supervisor_id::text FROM supervisor_assignments a WHERE a.user_id = p.id
                    ORDER BY a.assigned_at LIMIT 1), p.id::text) AS sup
    FROM profiles p
   WHERE (lower(p.username) LIKE 'tiara%' OR lower(p.display_name) LIKE 'tiara%')
     AND p.role IN ('user', 'schoolchild')
) x;
  IF n <> 1 THEN
    RAISE EXCEPTION 'Ditemukan % akun bernama Tiara (harus tepat 1). Sesuaikan filter di bagian 0.', n;
  END IF;
  SELECT x.t INTO uid FROM (
  SELECT p.id,
         p.id::text                               AS t,
         left(replace(p.id::text, '-', ''), 8)    AS u8,
         coalesce((SELECT a.supervisor_id::text FROM supervisor_assignments a WHERE a.user_id = p.id
                    ORDER BY a.assigned_at LIMIT 1), p.id::text) AS sup
    FROM profiles p
   WHERE (lower(p.username) LIKE 'tiara%' OR lower(p.display_name) LIKE 'tiara%')
     AND p.role IN ('user', 'schoolchild')
) x;

  IF EXISTS (SELECT 1 FROM sync_docs
              WHERE collection = 'transactions' AND NOT deleted
                AND data->>'user_id' = uid
                AND data->>'transaction_date' BETWEEN '2026-11-06' AND '2026-11-14'
                AND id NOT LIKE 'tx-nov26-%') THEN
    RAISE EXCEPTION 'Tiara sudah punya catatan lain di 6–14 Nov. Hapus dulu supaya tidak tercatat dua kali.';
  END IF;

  IF EXISTS (SELECT 1 FROM sync_docs
              WHERE collection = 'sub_wallets' AND NOT deleted
                AND data->>'userId' = uid
                AND coalesce(data->>'type', '') <> 'grant'
                AND coalesce((data->>'archived')::boolean, FALSE) = FALSE
                AND id NOT IN ('sw-' || uid || '-food', 'sw-' || uid || '-transport', 'sw-' || uid || '-bills',
                               'sw-' || uid || '-emergency', 'sw-' || uid || '-fun', 'sw-' || uid || '-vault')) THEN
    RAISE EXCEPTION 'Tiara sudah punya dompet buatan sendiri. Arsipkan dulu di aplikasi supaya kategorinya tidak bentrok.';
  END IF;
END $$;

-- ------------------------------------------------------------
-- 1. Anggaran: Rp2.000.000/bulan, Rp500.000/minggu; November Rp2.250.000
-- ------------------------------------------------------------
INSERT INTO sync_docs (collection, id, owner_id, data, rev, seq, deleted, updated_by, updated_at)
SELECT 'budget_configs', 'bc-' || u.t, u.id,
       jsonb_build_object(
         'id', 'bc-' || u.t,
         'userId', u.t,
         'monthlyBudget', 2000000,
         'mandatorySavingsTarget', 0,
         'cycleStartDay', 1,
         'incomeMode', 'weekly',
         'weeklyAmount', 500000,
         'rolloverPolicy', 'split_choice',
         'effectiveScope', 'current_month',
         'effectiveFromCycle', '2026-11',
         'monthOverrides', jsonb_build_object('2026-11', jsonb_build_object(
             'monthlyBudget', 2250000, 'mandatorySavingsTarget', 0, 'incomeMode', 'weekly', 'weeklyAmount', 500000)),
         'updatedAt', '2026-11-06T08:00:00.000Z',
         'updatedBy', u.sup),
       1, nextval('sync_seq'), FALSE, NULL, now()
  FROM (
  SELECT p.id,
         p.id::text                               AS t,
         left(replace(p.id::text, '-', ''), 8)    AS u8,
         coalesce((SELECT a.supervisor_id::text FROM supervisor_assignments a WHERE a.user_id = p.id
                    ORDER BY a.assigned_at LIMIT 1), p.id::text) AS sup
    FROM profiles p
   WHERE (lower(p.username) LIKE 'tiara%' OR lower(p.display_name) LIKE 'tiara%')
     AND p.role IN ('user', 'schoolchild')
) u
ON CONFLICT (collection, id) DO UPDATE
   SET owner_id   = EXCLUDED.owner_id,
       -- kebijakan sisa bulan yang sudah dipilih orang tua dipertahankan
       data       = EXCLUDED.data || CASE WHEN NOT sync_docs.deleted AND sync_docs.data ? 'rolloverPolicy'
                                          THEN jsonb_build_object('rolloverPolicy', sync_docs.data->'rolloverPolicy')
                                          ELSE '{}'::jsonb END,
       rev        = sync_docs.rev + 1,
       seq        = EXCLUDED.seq,
       deleted    = FALSE,
       updated_by = NULL,
       updated_at = now();

-- ------------------------------------------------------------
-- 2. Kategori buatan Tiara (ditambahkan ke yang sudah ada, tanpa nama kembar)
-- ------------------------------------------------------------
INSERT INTO sync_docs (collection, id, owner_id, data, rev, seq, deleted, updated_by, updated_at)
SELECT 'category_sets', 'cs-' || u.t, u.id,
       jsonb_build_object('id', 'cs-' || u.t, 'userId', u.t, 'custom', $j$[{"name":"Perlengkapan Harian","kind":"expense","group":"need","color":"#1CB0A0","createdAt":"2026-11-06T08:00:00.000Z"},{"name":"Kesehatan","kind":"expense","group":"need","color":"#FF9600","createdAt":"2026-11-06T08:00:00.000Z"}]$j$::jsonb,
                          'hidden', '[]'::jsonb, 'updatedAt', '2026-11-06T08:00:00.000Z'),
       1, nextval('sync_seq'), FALSE, NULL, now()
  FROM (
  SELECT p.id,
         p.id::text                               AS t,
         left(replace(p.id::text, '-', ''), 8)    AS u8,
         coalesce((SELECT a.supervisor_id::text FROM supervisor_assignments a WHERE a.user_id = p.id
                    ORDER BY a.assigned_at LIMIT 1), p.id::text) AS sup
    FROM profiles p
   WHERE (lower(p.username) LIKE 'tiara%' OR lower(p.display_name) LIKE 'tiara%')
     AND p.role IN ('user', 'schoolchild')
) u
ON CONFLICT (collection, id) DO UPDATE
   SET owner_id   = EXCLUDED.owner_id,
       data       = CASE
                      WHEN sync_docs.deleted THEN EXCLUDED.data
                      ELSE jsonb_set(sync_docs.data, '{custom}',
                             coalesce(sync_docs.data->'custom', '[]'::jsonb) ||
                             coalesce((SELECT jsonb_agg(c)
                                         FROM jsonb_array_elements(EXCLUDED.data->'custom') c
                                        WHERE NOT EXISTS (
                                          SELECT 1 FROM jsonb_array_elements(coalesce(sync_docs.data->'custom', '[]'::jsonb)) o
                                           WHERE lower(o->>'name') = lower(c->>'name'))), '[]'::jsonb))
                    END,
       rev        = sync_docs.rev + 1,
       seq        = EXCLUDED.seq,
       deleted    = FALSE,
       updated_by = NULL,
       updated_at = now();

-- ------------------------------------------------------------
-- 3. Dompet & 4. Catatan kas
-- ------------------------------------------------------------
INSERT INTO sync_docs (collection, id, owner_id, data, rev, seq, deleted, updated_by, updated_at)
SELECT d.coll, d.doc->>'id', u.id, d.doc, 1, nextval('sync_seq'), FALSE, NULL, now()
  FROM (
  SELECT p.id,
         p.id::text                               AS t,
         left(replace(p.id::text, '-', ''), 8)    AS u8,
         coalesce((SELECT a.supervisor_id::text FROM supervisor_assignments a WHERE a.user_id = p.id
                    ORDER BY a.assigned_at LIMIT 1), p.id::text) AS sup
    FROM profiles p
   WHERE (lower(p.username) LIKE 'tiara%' OR lower(p.display_name) LIKE 'tiara%')
     AND p.role IN ('user', 'schoolchild')
) u
 CROSS JOIN LATERAL (
   SELECT 'sub_wallets' AS coll, e AS doc
     FROM jsonb_array_elements(replace(replace($j$[{"id":"sw-__UID__-food","userId":"__UID__","key":"food","name":"Dompet Makan & Harian","type":"operational","allocated":800000,"cycleKey":"2026-11","categories":["Makan Pokok","Jajan/Cemilan","Kopi/Minuman","Kuliah/Alat Tulis","Perlengkapan Harian","Kesehatan"],"openedVia":"manual","openedAt":"2026-11-06T08:00:00.000Z","openedBy":"__UID__","createdAt":"2026-11-06T08:00:00.000Z","updatedAt":"2026-11-14T13:00:00.000Z"},{"id":"sw-__UID__-transport","userId":"__UID__","key":"transport","name":"Dompet Transportasi","type":"operational","allocated":120000,"cycleKey":"2026-11","categories":["Transportasi"],"openedVia":"manual","openedAt":"2026-11-06T08:00:00.000Z","openedBy":"__UID__","createdAt":"2026-11-06T08:00:00.000Z","updatedAt":"2026-11-14T13:00:00.000Z"},{"id":"sw-__UID__-bills","userId":"__UID__","key":"bills","name":"Dompet Tagihan & Komitmen Rutin","type":"commitment","allocated":130000,"cycleKey":"2026-11","categories":["Tagihan"],"isLocked":true,"openedVia":"manual","openedAt":"2026-11-06T08:00:00.000Z","openedBy":"__UID__","createdAt":"2026-11-06T08:00:00.000Z","updatedAt":"2026-11-14T13:00:00.000Z"},{"id":"sw-__UID__-emergency","userId":"__UID__","key":"emergency","name":"Dompet Dana Darurat","type":"emergency","allocated":0,"cycleKey":"2026-11","categories":[],"openedVia":"manual","openedAt":"2026-11-06T08:00:00.000Z","openedBy":"__UID__","createdAt":"2026-11-06T08:00:00.000Z","updatedAt":"2026-11-14T13:00:00.000Z"},{"id":"sw-__UID__-fun","userId":"__UID__","key":"fun","name":"Dompet Keinginan & Hiburan","type":"operational","allocated":250000,"cycleKey":"2026-11","categories":["Nongkrong","Belanja/Hiburan","Lainnya"],"openedVia":"manual","openedAt":"2026-11-06T08:00:00.000Z","openedBy":"__UID__","createdAt":"2026-11-06T08:00:00.000Z","updatedAt":"2026-11-14T13:00:00.000Z"},{"id":"sw-__UID__-vault","userId":"__UID__","key":"vault","name":"Brankas Tabungan","type":"savings","allocated":0,"cycleKey":"2026-11","categories":[],"openedVia":"manual","openedAt":"2026-11-06T08:00:00.000Z","openedBy":"__UID__","createdAt":"2026-11-06T08:00:00.000Z","updatedAt":"2026-11-14T13:00:00.000Z"}]$j$, '__UID__', u.t), '__U8__', u.u8)::jsonb) e
   UNION ALL
   SELECT 'transactions', e
     FROM jsonb_array_elements(replace(replace($j$[{"id":"tx-nov26-__U8__-001","user_id":"__UID__","type":"expense","category":"Tagihan","need_or_want":"need","title":"Laundry","total_amount":62260,"is_itemized":false,"points_earned":0,"xp_earned":0,"transaction_date":"2026-11-06","created_at":"2026-11-06T13:00:00.000Z","items":[{"id":"item-nov26-__U8__-001-0","transaction_id":"tx-nov26-__U8__-001","item_name":"Laundry","quantity":1,"unit_price":62260,"subtotal":62260}],"backdated":true,"walletId":"sw-__UID__-bills"},{"id":"tx-nov26-__U8__-002","user_id":"__UID__","type":"expense","category":"Makan Pokok","need_or_want":"need","title":"Makan","total_amount":14373,"is_itemized":false,"points_earned":0,"xp_earned":0,"transaction_date":"2026-11-06","created_at":"2026-11-06T14:00:00.000Z","items":[{"id":"item-nov26-__U8__-002-0","transaction_id":"tx-nov26-__U8__-002","item_name":"Makan","quantity":1,"unit_price":14373,"subtotal":14373}],"backdated":true,"walletId":"sw-__UID__-food"},{"id":"tx-nov26-__U8__-003","user_id":"__UID__","type":"expense","category":"Makan Pokok","need_or_want":"need","title":"Makan Siang & Makan","total_amount":40300,"is_itemized":true,"points_earned":0,"xp_earned":0,"transaction_date":"2026-11-07","created_at":"2026-11-07T15:00:00.000Z","items":[{"id":"item-nov26-__U8__-003-0","transaction_id":"tx-nov26-__U8__-003","item_name":"Makan Siang","quantity":1,"unit_price":13300,"subtotal":13300},{"id":"item-nov26-__U8__-003-1","transaction_id":"tx-nov26-__U8__-003","item_name":"Makan","quantity":1,"unit_price":27000,"subtotal":27000}],"backdated":true,"walletId":"sw-__UID__-food"},{"id":"tx-nov26-__U8__-004","user_id":"__UID__","type":"expense","category":"Transportasi","need_or_want":"need","title":"Grab & Grab","total_amount":22800,"is_itemized":true,"points_earned":0,"xp_earned":0,"transaction_date":"2026-11-07","created_at":"2026-11-07T16:00:00.000Z","items":[{"id":"item-nov26-__U8__-004-0","transaction_id":"tx-nov26-__U8__-004","item_name":"Grab","quantity":1,"unit_price":9800,"subtotal":9800},{"id":"item-nov26-__U8__-004-1","transaction_id":"tx-nov26-__U8__-004","item_name":"Grab","quantity":1,"unit_price":13000,"subtotal":13000}],"backdated":true,"walletId":"sw-__UID__-transport"},{"id":"tx-nov26-__U8__-005","user_id":"__UID__","type":"expense","category":"Kuliah/Alat Tulis","need_or_want":"need","title":"Cat Sakura, Paperbag (+1 lainnya)","total_amount":66000,"is_itemized":true,"points_earned":0,"xp_earned":0,"transaction_date":"2026-11-07","created_at":"2026-11-07T17:00:00.000Z","items":[{"id":"item-nov26-__U8__-005-0","transaction_id":"tx-nov26-__U8__-005","item_name":"Cat Sakura","quantity":2,"unit_price":25000,"subtotal":50000},{"id":"item-nov26-__U8__-005-1","transaction_id":"tx-nov26-__U8__-005","item_name":"Paperbag","quantity":1,"unit_price":3000,"subtotal":3000},{"id":"item-nov26-__U8__-005-2","transaction_id":"tx-nov26-__U8__-005","item_name":"Penghapus Krayon","quantity":1,"unit_price":13000,"subtotal":13000}],"backdated":true,"walletId":"sw-__UID__-food"},{"id":"tx-nov26-__U8__-006","user_id":"__UID__","type":"expense","category":"Perlengkapan Harian","need_or_want":"need","title":"Tas Sabun untuk KI","total_amount":31000,"is_itemized":false,"points_earned":0,"xp_earned":0,"transaction_date":"2026-11-07","created_at":"2026-11-07T18:00:00.000Z","items":[{"id":"item-nov26-__U8__-006-0","transaction_id":"tx-nov26-__U8__-006","item_name":"Tas Sabun untuk KI","quantity":1,"unit_price":31000,"subtotal":31000}],"backdated":true,"walletId":"sw-__UID__-food"},{"id":"tx-nov26-__U8__-007","user_id":"__UID__","type":"expense","category":"Makan Pokok","need_or_want":"need","title":"Makan & Makan","total_amount":32470,"is_itemized":true,"points_earned":0,"xp_earned":0,"transaction_date":"2026-11-08","created_at":"2026-11-08T19:00:00.000Z","items":[{"id":"item-nov26-__U8__-007-0","transaction_id":"tx-nov26-__U8__-007","item_name":"Makan","quantity":1,"unit_price":18900,"subtotal":18900},{"id":"item-nov26-__U8__-007-1","transaction_id":"tx-nov26-__U8__-007","item_name":"Makan","quantity":1,"unit_price":13570,"subtotal":13570}],"backdated":true,"walletId":"sw-__UID__-food"},{"id":"tx-nov26-__U8__-008","user_id":"__UID__","type":"expense","category":"Transportasi","need_or_want":"need","title":"Grab & Grab","total_amount":16000,"is_itemized":true,"points_earned":0,"xp_earned":0,"transaction_date":"2026-11-09","created_at":"2026-11-09T12:00:00.000Z","items":[{"id":"item-nov26-__U8__-008-0","transaction_id":"tx-nov26-__U8__-008","item_name":"Grab","quantity":1,"unit_price":8000,"subtotal":8000},{"id":"item-nov26-__U8__-008-1","transaction_id":"tx-nov26-__U8__-008","item_name":"Grab","quantity":1,"unit_price":8000,"subtotal":8000}],"backdated":true,"walletId":"sw-__UID__-transport"},{"id":"tx-nov26-__U8__-009","user_id":"__UID__","type":"expense","category":"Makan Pokok","need_or_want":"need","title":"Makan","total_amount":26000,"is_itemized":false,"points_earned":0,"xp_earned":0,"transaction_date":"2026-11-09","created_at":"2026-11-09T13:00:00.000Z","items":[{"id":"item-nov26-__U8__-009-0","transaction_id":"tx-nov26-__U8__-009","item_name":"Makan","quantity":1,"unit_price":26000,"subtotal":26000}],"backdated":true,"walletId":"sw-__UID__-food"},{"id":"tx-nov26-__U8__-010","user_id":"__UID__","type":"expense","category":"Transportasi","need_or_want":"need","title":"Grab & Grab","total_amount":21000,"is_itemized":true,"points_earned":0,"xp_earned":0,"transaction_date":"2026-11-10","created_at":"2026-11-10T14:00:00.000Z","items":[{"id":"item-nov26-__U8__-010-0","transaction_id":"tx-nov26-__U8__-010","item_name":"Grab","quantity":1,"unit_price":8000,"subtotal":8000},{"id":"item-nov26-__U8__-010-1","transaction_id":"tx-nov26-__U8__-010","item_name":"Grab","quantity":1,"unit_price":13000,"subtotal":13000}],"backdated":true,"walletId":"sw-__UID__-transport"},{"id":"tx-nov26-__U8__-011","user_id":"__UID__","type":"expense","category":"Kuliah/Alat Tulis","need_or_want":"need","title":"Sampul A3 + Ring","total_amount":15000,"is_itemized":false,"points_earned":0,"xp_earned":0,"transaction_date":"2026-11-10","created_at":"2026-11-10T15:00:00.000Z","items":[{"id":"item-nov26-__U8__-011-0","transaction_id":"tx-nov26-__U8__-011","item_name":"Sampul A3 + Ring","quantity":1,"unit_price":15000,"subtotal":15000}],"backdated":true,"walletId":"sw-__UID__-food"},{"id":"tx-nov26-__U8__-012","user_id":"__UID__","type":"expense","category":"Makan Pokok","need_or_want":"need","title":"Makan","total_amount":14000,"is_itemized":false,"points_earned":0,"xp_earned":0,"transaction_date":"2026-11-10","created_at":"2026-11-10T16:00:00.000Z","items":[{"id":"item-nov26-__U8__-012-0","transaction_id":"tx-nov26-__U8__-012","item_name":"Makan","quantity":1,"unit_price":14000,"subtotal":14000}],"backdated":true,"walletId":"sw-__UID__-food"},{"id":"tx-nov26-__U8__-013","user_id":"__UID__","type":"expense","category":"Perlengkapan Harian","need_or_want":"need","title":"Bantal, Sabun Mandi (+3 lainnya)","total_amount":182000,"is_itemized":true,"points_earned":0,"xp_earned":0,"transaction_date":"2026-11-10","created_at":"2026-11-10T17:00:00.000Z","items":[{"id":"item-nov26-__U8__-013-0","transaction_id":"tx-nov26-__U8__-013","item_name":"Bantal","quantity":1,"unit_price":83000,"subtotal":83000},{"id":"item-nov26-__U8__-013-1","transaction_id":"tx-nov26-__U8__-013","item_name":"Sabun Mandi","quantity":1,"unit_price":32000,"subtotal":32000},{"id":"item-nov26-__U8__-013-2","transaction_id":"tx-nov26-__U8__-013","item_name":"Trash Bag","quantity":1,"unit_price":24000,"subtotal":24000},{"id":"item-nov26-__U8__-013-3","transaction_id":"tx-nov26-__U8__-013","item_name":"Tempat Sabun Kecil","quantity":1,"unit_price":20000,"subtotal":20000},{"id":"item-nov26-__U8__-013-4","transaction_id":"tx-nov26-__U8__-013","item_name":"Shampoo","quantity":1,"unit_price":23000,"subtotal":23000}],"backdated":true,"walletId":"sw-__UID__-food"},{"id":"tx-nov26-__U8__-014","user_id":"__UID__","type":"expense","category":"Kopi/Minuman","need_or_want":"want","title":"Aqua","total_amount":24000,"is_itemized":false,"points_earned":0,"xp_earned":0,"transaction_date":"2026-11-10","created_at":"2026-11-10T18:00:00.000Z","items":[{"id":"item-nov26-__U8__-014-0","transaction_id":"tx-nov26-__U8__-014","item_name":"Aqua","quantity":2,"unit_price":12000,"subtotal":24000}],"backdated":true,"walletId":"sw-__UID__-food"},{"id":"tx-nov26-__U8__-015","user_id":"__UID__","type":"expense","category":"Jajan/Cemilan","need_or_want":"want","title":"Pop Mie, Taro (+4 lainnya)","total_amount":61000,"is_itemized":true,"points_earned":0,"xp_earned":0,"transaction_date":"2026-11-10","created_at":"2026-11-10T19:00:00.000Z","items":[{"id":"item-nov26-__U8__-015-0","transaction_id":"tx-nov26-__U8__-015","item_name":"Pop Mie","quantity":1,"unit_price":5000,"subtotal":5000},{"id":"item-nov26-__U8__-015-1","transaction_id":"tx-nov26-__U8__-015","item_name":"Taro","quantity":1,"unit_price":12000,"subtotal":12000},{"id":"item-nov26-__U8__-015-2","transaction_id":"tx-nov26-__U8__-015","item_name":"Chitato","quantity":1,"unit_price":12000,"subtotal":12000},{"id":"item-nov26-__U8__-015-3","transaction_id":"tx-nov26-__U8__-015","item_name":"Lays","quantity":1,"unit_price":15000,"subtotal":15000},{"id":"item-nov26-__U8__-015-4","transaction_id":"tx-nov26-__U8__-015","item_name":"Wow Spagetti","quantity":2,"unit_price":3000,"subtotal":6000},{"id":"item-nov26-__U8__-015-5","transaction_id":"tx-nov26-__U8__-015","item_name":"Yupi","quantity":1,"unit_price":11000,"subtotal":11000}],"backdated":true,"walletId":"sw-__UID__-food"},{"id":"tx-nov26-__U8__-016","user_id":"__UID__","type":"expense","category":"Kesehatan","need_or_want":"need","title":"Obat Batuk (Permen) & Adem Sari","total_amount":12000,"is_itemized":true,"points_earned":0,"xp_earned":0,"transaction_date":"2026-11-10","created_at":"2026-11-10T12:00:00.000Z","items":[{"id":"item-nov26-__U8__-016-0","transaction_id":"tx-nov26-__U8__-016","item_name":"Obat Batuk (Permen)","quantity":1,"unit_price":7000,"subtotal":7000},{"id":"item-nov26-__U8__-016-1","transaction_id":"tx-nov26-__U8__-016","item_name":"Adem Sari","quantity":1,"unit_price":5000,"subtotal":5000}],"backdated":true,"walletId":"sw-__UID__-food"},{"id":"tx-nov26-__U8__-017","user_id":"__UID__","type":"expense","category":"Transportasi","need_or_want":"need","title":"Grab Car & Grab Car","total_amount":20000,"is_itemized":true,"points_earned":0,"xp_earned":0,"transaction_date":"2026-11-11","created_at":"2026-11-11T13:00:00.000Z","items":[{"id":"item-nov26-__U8__-017-0","transaction_id":"tx-nov26-__U8__-017","item_name":"Grab Car","quantity":1,"unit_price":10000,"subtotal":10000},{"id":"item-nov26-__U8__-017-1","transaction_id":"tx-nov26-__U8__-017","item_name":"Grab Car","quantity":1,"unit_price":10000,"subtotal":10000}],"backdated":true,"walletId":"sw-__UID__-transport"},{"id":"tx-nov26-__U8__-018","user_id":"__UID__","type":"expense","category":"Belanja/Hiburan","need_or_want":"want","title":"Bolu Oleh-oleh & Floating Coin","total_amount":200000,"is_itemized":true,"points_earned":0,"xp_earned":0,"transaction_date":"2026-11-12","created_at":"2026-11-12T14:00:00.000Z","items":[{"id":"item-nov26-__U8__-018-0","transaction_id":"tx-nov26-__U8__-018","item_name":"Bolu Oleh-oleh","quantity":1,"unit_price":95000,"subtotal":95000},{"id":"item-nov26-__U8__-018-1","transaction_id":"tx-nov26-__U8__-018","item_name":"Floating Coin","quantity":1,"unit_price":105000,"subtotal":105000}],"backdated":true,"walletId":"sw-__UID__-fun"},{"id":"tx-nov26-__U8__-019","user_id":"__UID__","type":"expense","category":"Jajan/Cemilan","need_or_want":"want","title":"Strawberry & Raspberry","total_amount":33000,"is_itemized":false,"points_earned":0,"xp_earned":0,"transaction_date":"2026-11-12","created_at":"2026-11-12T15:00:00.000Z","items":[{"id":"item-nov26-__U8__-019-0","transaction_id":"tx-nov26-__U8__-019","item_name":"Strawberry & Raspberry","quantity":1,"unit_price":33000,"subtotal":33000}],"backdated":true,"walletId":"sw-__UID__-food"},{"id":"tx-nov26-__U8__-020","user_id":"__UID__","type":"expense","category":"Tagihan","need_or_want":"need","title":"Pulsa","total_amount":52000,"is_itemized":false,"points_earned":0,"xp_earned":0,"transaction_date":"2026-11-12","created_at":"2026-11-12T16:00:00.000Z","items":[{"id":"item-nov26-__U8__-020-0","transaction_id":"tx-nov26-__U8__-020","item_name":"Pulsa","quantity":1,"unit_price":52000,"subtotal":52000}],"backdated":true,"walletId":"sw-__UID__-bills"},{"id":"tx-nov26-__U8__-021","user_id":"__UID__","type":"expense","category":"Makan Pokok","need_or_want":"need","title":"Makan Malam & Lauk Instan","total_amount":71000,"is_itemized":true,"points_earned":0,"xp_earned":0,"transaction_date":"2026-11-12","created_at":"2026-11-12T17:00:00.000Z","items":[{"id":"item-nov26-__U8__-021-0","transaction_id":"tx-nov26-__U8__-021","item_name":"Makan Malam","quantity":1,"unit_price":26000,"subtotal":26000},{"id":"item-nov26-__U8__-021-1","transaction_id":"tx-nov26-__U8__-021","item_name":"Lauk Instan","quantity":2,"unit_price":22500,"subtotal":45000}],"backdated":true,"walletId":"sw-__UID__-food"},{"id":"tx-nov26-__U8__-022","user_id":"__UID__","type":"expense","category":"Transportasi","need_or_want":"need","title":"Grab","total_amount":10000,"is_itemized":false,"points_earned":0,"xp_earned":0,"transaction_date":"2026-11-12","created_at":"2026-11-12T18:00:00.000Z","items":[{"id":"item-nov26-__U8__-022-0","transaction_id":"tx-nov26-__U8__-022","item_name":"Grab","quantity":1,"unit_price":10000,"subtotal":10000}],"backdated":true,"walletId":"sw-__UID__-transport"},{"id":"tx-nov26-__U8__-023","user_id":"__UID__","type":"expense","category":"Perlengkapan Harian","need_or_want":"need","title":"Plastik","total_amount":2000,"is_itemized":false,"points_earned":0,"xp_earned":0,"transaction_date":"2026-11-12","created_at":"2026-11-12T19:00:00.000Z","items":[{"id":"item-nov26-__U8__-023-0","transaction_id":"tx-nov26-__U8__-023","item_name":"Plastik","quantity":1,"unit_price":2000,"subtotal":2000}],"backdated":true,"walletId":"sw-__UID__-food"},{"id":"tx-nov26-__U8__-024","user_id":"__UID__","type":"expense","category":"Makan Pokok","need_or_want":"need","title":"Makan","total_amount":21000,"is_itemized":false,"points_earned":0,"xp_earned":0,"transaction_date":"2026-11-13","created_at":"2026-11-13T12:00:00.000Z","items":[{"id":"item-nov26-__U8__-024-0","transaction_id":"tx-nov26-__U8__-024","item_name":"Makan","quantity":1,"unit_price":21000,"subtotal":21000}],"backdated":true,"walletId":"sw-__UID__-food"},{"id":"tx-nov26-__U8__-025","user_id":"__UID__","type":"expense","category":"Makan Pokok","need_or_want":"need","title":"Makan & Minum & Makan Indomaret","total_amount":38000,"is_itemized":true,"points_earned":0,"xp_earned":0,"transaction_date":"2026-11-14","created_at":"2026-11-14T13:00:00.000Z","items":[{"id":"item-nov26-__U8__-025-0","transaction_id":"tx-nov26-__U8__-025","item_name":"Makan","quantity":1,"unit_price":13000,"subtotal":13000},{"id":"item-nov26-__U8__-025-1","transaction_id":"tx-nov26-__U8__-025","item_name":"Minum & Makan Indomaret","quantity":1,"unit_price":25000,"subtotal":25000}],"backdated":true,"walletId":"sw-__UID__-food"},{"id":"tx-nov26-__U8__-026","user_id":"__UID__","type":"expense","category":"Kuliah/Alat Tulis","need_or_want":"need","title":"Uang Tugas MK Material","total_amount":15000,"is_itemized":false,"points_earned":0,"xp_earned":0,"transaction_date":"2026-11-14","created_at":"2026-11-14T14:00:00.000Z","items":[{"id":"item-nov26-__U8__-026-0","transaction_id":"tx-nov26-__U8__-026","item_name":"Uang Tugas MK Material","quantity":1,"unit_price":15000,"subtotal":15000}],"backdated":true,"walletId":"sw-__UID__-food"},{"id":"tx-nov26-__U8__-in1","user_id":"__UID__","type":"income","category":"Uang Saku Bulanan","need_or_want":"income","title":"Uang saku minggu ke-1","total_amount":500000,"is_itemized":false,"points_earned":0,"xp_earned":0,"transaction_date":"2026-11-06","created_at":"2026-11-06T08:00:00.000Z","items":[],"backdated":true,"createdByRole":"child","verificationStatus":"verified"},{"id":"tx-nov26-__U8__-in2","user_id":"__UID__","type":"income","category":"Bonus Orang Tua / Abang","need_or_want":"income","title":"Uang persiapan study banding Bandung","total_amount":300000,"is_itemized":false,"points_earned":0,"xp_earned":0,"transaction_date":"2026-11-10","created_at":"2026-11-10T08:00:00.000Z","items":[],"backdated":true,"createdByRole":"child","verificationStatus":"verified"},{"id":"tx-nov26-__U8__-in3","user_id":"__UID__","type":"income","category":"Uang Saku Bulanan","need_or_want":"income","title":"Uang saku minggu ke-2 (diberi lebih awal untuk study banding)","total_amount":500000,"is_itemized":false,"points_earned":0,"xp_earned":0,"transaction_date":"2026-11-11","created_at":"2026-11-11T08:00:00.000Z","items":[],"backdated":true,"createdByRole":"child","verificationStatus":"verified"}]$j$, '__UID__', u.t), '__U8__', u.u8)::jsonb) e
 ) d
ON CONFLICT (collection, id) DO UPDATE
   SET owner_id   = EXCLUDED.owner_id,
       data       = EXCLUDED.data,
       rev        = sync_docs.rev + 1,
       seq        = EXCLUDED.seq,
       deleted    = FALSE,
       updated_by = NULL,
       updated_at = now();

-- ------------------------------------------------------------
-- 5. Profil Tiara: target bulan ini mengikuti anggaran November
-- ------------------------------------------------------------
UPDATE sync_docs d
   SET data       = d.data || jsonb_build_object('monthly_budget_target', 2250000,
                                                 'monthly_saving_target', 0,
                                                 'weekly_income_amount', 500000),
       rev        = d.rev + 1,
       seq        = nextval('sync_seq'),
       updated_by = NULL,
       updated_at = now()
  FROM (
  SELECT p.id,
         p.id::text                               AS t,
         left(replace(p.id::text, '-', ''), 8)    AS u8,
         coalesce((SELECT a.supervisor_id::text FROM supervisor_assignments a WHERE a.user_id = p.id
                    ORDER BY a.assigned_at LIMIT 1), p.id::text) AS sup
    FROM profiles p
   WHERE (lower(p.username) LIKE 'tiara%' OR lower(p.display_name) LIKE 'tiara%')
     AND p.role IN ('user', 'schoolchild')
) u
 WHERE d.collection = 'profiles' AND d.id = u.t AND NOT d.deleted;

-- ------------------------------------------------------------
-- 6. PERIKSA sebelum COMMIT
-- ------------------------------------------------------------
-- a. Dompet: alokasi, terpakai, sisa
SELECT w.data->>'name'                                   AS dompet,
       (w.data->>'allocated')::numeric                   AS dialokasikan,
       coalesce(sum((t.data->>'total_amount')::numeric), 0) AS terpakai,
       (w.data->>'allocated')::numeric - coalesce(sum((t.data->>'total_amount')::numeric), 0) AS sisa
  FROM (
  SELECT p.id,
         p.id::text                               AS t,
         left(replace(p.id::text, '-', ''), 8)    AS u8,
         coalesce((SELECT a.supervisor_id::text FROM supervisor_assignments a WHERE a.user_id = p.id
                    ORDER BY a.assigned_at LIMIT 1), p.id::text) AS sup
    FROM profiles p
   WHERE (lower(p.username) LIKE 'tiara%' OR lower(p.display_name) LIKE 'tiara%')
     AND p.role IN ('user', 'schoolchild')
) u
  JOIN sync_docs w ON w.collection = 'sub_wallets' AND NOT w.deleted AND w.data->>'userId' = u.t
  LEFT JOIN sync_docs t ON t.collection = 'transactions' AND NOT t.deleted
                       AND t.data->>'walletId' = w.id AND t.data->>'type' = 'expense'
 GROUP BY w.id, w.data
 ORDER BY dialokasikan DESC;

-- b. Anggaran vs uang yang benar-benar diterima (harapan: 2.250.000 | 1.300.000 | 1.102.203 | 1.147.797 | 197.797)
SELECT 2250000                                                                       AS anggaran_november,
       sum(amt) FILTER (WHERE typ = 'income')                                        AS uang_diterima,
       sum(amt) FILTER (WHERE typ = 'expense')                                       AS pengeluaran,
       2250000 - sum(amt) FILTER (WHERE typ = 'expense')                             AS sisa_anggaran,
       sum(amt) FILTER (WHERE typ = 'income') - sum(amt) FILTER (WHERE typ = 'expense') AS saldo_seharusnya
  FROM (SELECT t.data->>'type' AS typ, (t.data->>'total_amount')::numeric AS amt
          FROM (
  SELECT p.id,
         p.id::text                               AS t,
         left(replace(p.id::text, '-', ''), 8)    AS u8,
         coalesce((SELECT a.supervisor_id::text FROM supervisor_assignments a WHERE a.user_id = p.id
                    ORDER BY a.assigned_at LIMIT 1), p.id::text) AS sup
    FROM profiles p
   WHERE (lower(p.username) LIKE 'tiara%' OR lower(p.display_name) LIKE 'tiara%')
     AND p.role IN ('user', 'schoolchild')
) u
          JOIN sync_docs t ON t.collection = 'transactions' AND NOT t.deleted AND t.data->>'user_id' = u.t
         WHERE t.data->>'transaction_date' LIKE '2026-11-%') x;

-- Bila angka di atas sudah benar, biarkan COMMIT. Bila ragu, ganti COMMIT menjadi ROLLBACK lalu jalankan ulang.
COMMIT;

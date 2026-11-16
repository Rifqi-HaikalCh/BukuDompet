// Uji V5.7: catat tanggal lampau, target mandiri, peta menu, warna identitas chat, tampilan dompet.
// Jalankan: npx tsx tests/finance/v57.test.mts
import assert from "node:assert/strict";
import { MAX_BACKDATE_DAYS, earliestBackdate, resolveRecordDate, transactionLockReason } from "../../src/lib/transaction-rules.ts";
import { activeBudgetAt, applyBudgetChange, defaultBudgetFor, validateBudgetInput } from "../../src/lib/finance/budget.ts";
import { cycleTotals } from "../../src/lib/finance/ledger.ts";
import { SECTIONS, SECTION_ORDER, isSubItemActive, sectionOfPath } from "../../src/lib/nav-sections.ts";
import { IDENTITY_PALETTE, contrastRatio, identityColorFor } from "../../src/components/family/identity-colors.ts";
import { DEFAULT_PIGGY_SKIN, DEFAULT_WALLET_SKIN, SKIN_BACKGROUNDS, PIGGY_CHARACTERS, WALLET_CHARACTERS, normalizeSkin } from "../../src/lib/skins.ts";
import { analyzeSpendingDetective } from "../../src/lib/spending-detective.ts";
import { unlockedBudget, weeklyToMonthly, budgetChangeWarning } from "../../src/lib/finance/budget.ts";
import type { BudgetConfig } from "../../src/lib/finance/types.ts";
import { buildFinanceContext } from "../../src/lib/finance/context.ts";
import { deltaPct, monthlyTrend } from "../../src/lib/finance/trend.ts";
import { groupDigits } from "../../src/components/ui/MoneyInput.tsx";
import type { FinTx } from "../../src/lib/finance/types.ts";

let pass = 0, fail = 0;
const t = (name: string, f: () => void) => {
  try { f(); pass++; console.log("  ok  ", name); } catch (e) { fail++; console.log("  GAGAL", name, "\n   ", (e as Error).message.split("\n").slice(0, 6).join("\n    ")); }
};

const TODAY = "2026-11-15";

console.log("Catat tanggal lampau");
t("tanggal kosong / hari ini / masa depan = hari ini, bukan lampau", () => {
  assert.deepEqual(resolveRecordDate(undefined, TODAY), { date: TODAY, backdated: false });
  assert.deepEqual(resolveRecordDate(TODAY, TODAY), { date: TODAY, backdated: false });
  assert.deepEqual(resolveRecordDate("2026-11-20", TODAY), { date: TODAY, backdated: false });
});
t("tanggal lampau valid diterima", () => {
  assert.deepEqual(resolveRecordDate("2026-10-28", TODAY), { date: "2026-10-28", backdated: true });
  assert.deepEqual(resolveRecordDate("2026-11-14", TODAY), { date: "2026-11-14", backdated: true });
});
t("format salah atau terlalu lama dikembalikan ke hari ini", () => {
  assert.equal(resolveRecordDate("kemarin", TODAY).backdated, false);
  assert.equal(resolveRecordDate("15-11-2026", TODAY).backdated, false);
  assert.equal(resolveRecordDate("2020-01-01", TODAY).backdated, false);
  assert.equal(resolveRecordDate("2026-01-05", TODAY).backdated, true);
});
t("batas mundur tepat MAX_BACKDATE_DAYS", () => {
  const e = earliestBackdate(TODAY);
  assert.equal(resolveRecordDate(e, TODAY).backdated, true);
  assert.equal(MAX_BACKDATE_DAYS, 366);
});
t("catatan lampau terkunci, kecuali baru dibuat hari ini oleh pemiliknya", () => {
  const old = { id: "a", user_id: "u1", type: "expense" as const, transaction_date: "2026-10-28", backdated: true, created_at: "2026-11-01T03:00:00.000Z" };
  assert.match(String(transactionLockReason(old, "u1", TODAY)), /terkunci/);
  const justNow = { ...old, created_at: "2026-11-15T03:00:00.000Z" };
  assert.equal(transactionLockReason(justNow, "u1", TODAY), null);
  assert.match(String(transactionLockReason(justNow, "u2", TODAY)), /pemilik/);
  // catatan lampau yang BUKAN hasil "catat tanggal lampau" tetap terkunci walau dibuat hari ini
  assert.match(String(transactionLockReason({ ...justNow, backdated: false }, "u1", TODAY)), /terkunci/);
});
t("pengeluaran lampau tetap mengurangi uang pada siklusnya (dan bukan siklus lain)", () => {
  const mk = (id: string, date: string, amount: number): FinTx => ({ id, user_id: "u1", type: "expense", category: "Makan Pokok", need_or_want: "need", title: "x", total_amount: amount, transaction_date: date, created_at: "2026-11-15T03:00:00.000Z" });
  const txs = [mk("1", "2026-10-28", 30000), mk("2", "2026-11-15", 20000)];
  const nov = cycleTotals(txs, "u1", { start: "2026-11-01", end: "2026-11-30" }, []);
  const okt = cycleTotals(txs, "u1", { start: "2026-10-01", end: "2026-10-31" }, []);
  assert.equal(nov.ownSpent, 20000);
  assert.equal(okt.ownSpent, 30000);
});

console.log("Target mandiri");
t("anggaran/tabungan baru divalidasi: tabungan harus lebih kecil dari anggaran", () => {
  const ok = validateBudgetInput({ monthlyBudget: 2_000_000, mandatorySavingsTarget: 500_000, cycleStartDay: 1, rolloverPolicy: "split_choice", effectiveScope: "current_month" });
  assert.equal(ok.ok, true);
  const bad = validateBudgetInput({ monthlyBudget: 500_000, mandatorySavingsTarget: 500_000, cycleStartDay: 1, rolloverPolicy: "split_choice", effectiveScope: "current_month" });
  assert.equal(bad.ok, false);
});
t("pengubahan target oleh pemilik mempertahankan tanggal siklus & kebijakan", () => {
  const fallback = defaultBudgetFor({ monthly_budget_target: 1_500_000, monthly_saving_target: 300_000 });
  const first = applyBudgetChange(undefined, { monthlyBudget: 2_000_000, mandatorySavingsTarget: 400_000, cycleStartDay: fallback.cycleStartDay, rolloverPolicy: "split_choice", effectiveScope: "current_month" }, { userId: "u1", byId: "u1", today: TODAY, nowIso: "2026-11-15T03:00:00.000Z", fallback });
  assert.equal(first.cycleStartDay, 1);
  assert.equal(first.rolloverPolicy, "split_choice");
  const active = activeBudgetAt(first, TODAY, fallback);
  assert.equal(active.monthlyBudget, 2_000_000);
  assert.equal(active.mandatorySavingsTarget, 400_000);
  assert.equal(active.hasPendingChange, false);
});
t("target 'bulan depan' tidak mengubah bulan berjalan", () => {
  const fallback = defaultBudgetFor({ monthly_budget_target: 1_500_000, monthly_saving_target: 300_000 });
  const cfg = applyBudgetChange(undefined, { monthlyBudget: 3_000_000, mandatorySavingsTarget: 600_000, cycleStartDay: 1, rolloverPolicy: "split_choice", effectiveScope: "next_month" }, { userId: "u1", byId: "u1", today: TODAY, nowIso: "2026-11-15T03:00:00.000Z", fallback });
  assert.equal(activeBudgetAt(cfg, TODAY, fallback).monthlyBudget, 1_500_000);
  assert.equal(activeBudgetAt(cfg, "2026-12-02", fallback).monthlyBudget, 3_000_000);
});

console.log("Peta menu");
t("alamat dipetakan ke ruang yang benar", () => {
  assert.equal(sectionOfPath("/app"), "portal");
  assert.equal(sectionOfPath("/app/"), "portal");
  assert.equal(sectionOfPath("/app/kas"), "kas");
  assert.equal(sectionOfPath("/app/kas/dompet"), "kas");
  assert.equal(sectionOfPath("/app/journey"), "kas");
  assert.equal(sectionOfPath("/app/chat"), "chat");
  assert.equal(sectionOfPath("/app/postingan/notifikasi"), "postingan");
  assert.equal(sectionOfPath("/app/pets?tab=shop"), "pet");
  assert.equal(sectionOfPath("/app/shop"), "pet");
  assert.equal(sectionOfPath("/app/quests"), "misi");
  assert.equal(sectionOfPath("/entah"), "portal");
});
t("lima ruang portal, tiap ruang punya tujuan + menu sendiri", () => {
  assert.deepEqual(SECTION_ORDER, ["kas", "chat", "postingan", "pet", "misi"]);
  for (const id of SECTION_ORDER) {
    assert.ok(SECTIONS[id].items.adult.length >= 1);
    assert.ok(SECTIONS[id].items.kid.length >= 1);
    assert.equal(sectionOfPath(SECTIONS[id].href.adult), id);
    for (const it of [...SECTIONS[id].items.adult, ...SECTIONS[id].items.kid]) assert.equal(sectionOfPath(it.href), id, it.href);
  }
});
t("menu Kas: Jurnal, Dompet, Peta; Postingan: Postingan, Peringkat, Notifikasi; Pet: Lemari, Butik, Adopsi", () => {
  assert.deepEqual(SECTIONS.kas.items.adult.map((i) => i.shortLabel), ["Jurnal", "Dompet", "Peta"]);
  assert.deepEqual(SECTIONS.postingan.items.adult.map((i) => i.shortLabel), ["Postingan", "Peringkat", "Notifikasi"]);
  assert.deepEqual(SECTIONS.pet.items.adult.map((i) => i.shortLabel), ["Lemari", "Butik", "Adopsi"]);
});
t("tepat satu submenu aktif per halaman", () => {
  const cases: [string, string, string][] = [
    ["/app/kas", "", "kas-jurnal"],
    ["/app/kas/dompet", "", "kas-dompet"],
    ["/app/kas/peta", "", "kas-peta"],
    ["/app/postingan", "", "post-feed"],
    ["/app/postingan/peringkat", "", "post-rank"],
    ["/app/postingan/notifikasi", "", "post-notif"],
    ["/app/pets", "", "pet-lemari"],
    ["/app/pets", "tab=wardrobe", "pet-lemari"],
    ["/app/pets", "tab=shop", "pet-butik"],
    ["/app/pets", "tab=kandang", "pet-adopsi"],
  ];
  for (const [path, q, want] of cases) {
    const sec = sectionOfPath(path);
    if (sec === "portal") throw new Error(path);
    const active = SECTIONS[sec].items.adult.filter((i) => isSubItemActive(i, path, q)).map((i) => i.key);
    assert.deepEqual(active, [want], `${path}?${q}`);
  }
});
t("anak SD: peta, games, celengan", () => {
  const kid = SECTIONS.kas.items.kid;
  assert.deepEqual(kid.filter((i) => isSubItemActive(i, "/app/journey", "")).map((i) => i.key), ["kid-cerita"]);
  assert.deepEqual(kid.filter((i) => isSubItemActive(i, "/app/journey", "tab=map")).map((i) => i.key), ["kid-peta"]);
  assert.deepEqual(kid.filter((i) => isSubItemActive(i, "/app/journey", "tab=games")).map((i) => i.key), ["kid-games"]);
  assert.deepEqual(kid.filter((i) => isSubItemActive(i, "/app/journey", "tab=piggy")).map((i) => i.key), ["kid-piggy"]);
});

console.log("Warna identitas chat");
t("tiap anggota (<= jumlah palet) mendapat warna berbeda dan stabil", () => {
  const ids = Array.from({ length: IDENTITY_PALETTE.length }, (_, i) => `00000000-0000-4000-8000-${String(i + 1).padStart(12, "0")}`);
  const colors = ids.map((id) => identityColorFor(id, ids).id);
  assert.equal(new Set(colors).size, ids.length);
  // urutan masukan berbeda -> warna sama (sama di semua perangkat)
  assert.equal(identityColorFor(ids[3], [...ids].reverse()).id, identityColorFor(ids[3], ids).id);
});
t("teks nama terbaca di atas latar gelembung (kontras >= 4,5:1)", () => {
  for (const c of IDENTITY_PALETTE) assert.ok(contrastRatio(c.name, c.bg) >= 4.5, `${c.id}: ${contrastRatio(c.name, c.bg).toFixed(2)}`);
});
t("teks isi (#3D352E) terbaca di atas semua latar gelembung (>= 7:1)", () => {
  for (const c of IDENTITY_PALETTE) assert.ok(contrastRatio("#3D352E", c.bg) >= 7, `${c.id}: ${contrastRatio("#3D352E", c.bg).toFixed(2)}`);
});

console.log("Tampilan dompet & celengan");
t("skin tak dikenal dirapikan ke bawaan", () => {
  assert.deepEqual(normalizeSkin("wallet", undefined), DEFAULT_WALLET_SKIN);
  assert.deepEqual(normalizeSkin("piggy", undefined), DEFAULT_PIGGY_SKIN);
  assert.deepEqual(normalizeSkin("wallet", { character: "naga", bg: "neon" }), DEFAULT_WALLET_SKIN);
  assert.deepEqual(normalizeSkin("piggy", { character: "kero", bg: "malam" }), { character: "kero", bg: "malam" });
  // Celengan klasik sudah dihapus: pilihan lama jatuh ke Pipo.
  assert.deepEqual(normalizeSkin("piggy", { character: "dino", bg: "malam" }), { character: "pipo", bg: "malam" });
});
t("ada >= 6 karakter dan >= 8 warna latar, id unik", () => {
  assert.ok(WALLET_CHARACTERS.length >= 6 && PIGGY_CHARACTERS.length >= 6 && SKIN_BACKGROUNDS.length >= 8);
  for (const list of [WALLET_CHARACTERS, PIGGY_CHARACTERS, SKIN_BACKGROUNDS]) assert.equal(new Set(list.map((x) => x.id)).size, list.length);
});

console.log("V5.8: uang mingguan, tren bulanan, format angka");
t("uang mingguan 500.000 = anggaran bulanan sekitar 2.167.000", () => {
  assert.equal(weeklyToMonthly(500000), 2167000);
});
t("uang terbuka minggu demi minggu, tidak melebihi anggaran", () => {
  const b = { monthlyBudget: 2167000, incomeMode: "weekly" as const, weeklyAmount: 500000 };
  assert.equal(unlockedBudget(b, 0), 500000);
  assert.equal(unlockedBudget(b, 6), 500000);
  assert.equal(unlockedBudget(b, 7), 1000000);
  assert.equal(unlockedBudget(b, 28), 2167000);
  assert.equal(unlockedBudget({ monthlyBudget: 1500000 }, 0), 1500000);
});
t("konteks keuangan mode mingguan: uang tersedia & tabungan wajib mengikuti minggu berjalan", () => {
  const cfg = { id: "bc-u1", userId: "u1", monthlyBudget: 2000000, mandatorySavingsTarget: 400000, cycleStartDay: 1, incomeMode: "weekly" as const, weeklyAmount: 500000, rolloverPolicy: "split_choice" as const, effectiveScope: "current_month" as const, effectiveFromCycle: "2026-11", updatedAt: "x", updatedBy: "u1" };
  const wk1 = buildFinanceContext({ userId: "u1", today: "2026-11-03", config: cfg, profile: {}, txs: [], wallets: [], closings: [] });
  assert.equal(wk1.monthlyCash, 500000);
  assert.equal(wk1.mandatoryNow, 100000);
  assert.equal(wk1.unallocated, 400000);
  assert.equal(wk1.monthlyCashFull, 2000000);
  const wk3 = buildFinanceContext({ userId: "u1", today: "2026-11-15", config: cfg, profile: {}, txs: [], wallets: [], closings: [] });
  assert.equal(wk3.monthlyCash, 1500000);
  assert.equal(wk3.mandatoryNow, 300000);
});
t("mode bulanan tidak berubah", () => {
  const ctx = buildFinanceContext({ userId: "u1", today: "2026-11-03", profile: { monthly_budget_target: 1500000, monthly_saving_target: 300000 }, txs: [], wallets: [], closings: [] });
  assert.equal(ctx.monthlyCash, 1500000);
  assert.equal(ctx.mandatoryNow, 300000);
});
t("tren bulanan: pemasukan, pengeluaran, tabungan per bulan; bulan kosong tetap ada", () => {
  const mk = (id: string, type: FinTx["type"], date: string, amount: number): FinTx => ({ id, user_id: "u1", type, category: "x", need_or_want: "need", title: "x", total_amount: amount, transaction_date: date, created_at: "2026-11-15T00:00:00Z" });
  const rows = monthlyTrend([mk("1", "income", "2026-11-02", 1000000), mk("2", "expense", "2026-11-10", 300000), mk("3", "saving", "2026-11-11", 200000), mk("4", "expense", "2026-10-30", 50000), mk("5", "income", "2026-11-03", 999, ), { ...mk("6", "income", "2026-11-04", 777), verificationStatus: "rejected" }], "u1", "2026-11", 6);
  assert.equal(rows.length, 6);
  assert.equal(rows[0].key, "2026-06");
  const nov = rows[5];
  assert.equal(nov.income, 1000999);
  assert.equal(nov.expense, 300000);
  assert.equal(nov.saved, 200000);
  assert.equal(nov.left, 1000999 - 300000 - 200000);
  assert.equal(rows[4].expense, 50000);
  assert.equal(rows[1].income, 0);
  assert.equal(deltaPct(150, 100), 50);
  assert.equal(deltaPct(5, 0), null);
});
t("format ribuan memakai titik", () => {
  assert.equal(groupDigits("2000000"), "2.000.000");
  assert.equal(groupDigits(1500), "1.500");
  assert.equal(groupDigits(""), "");
  assert.equal(groupDigits("abc12x3"), "123");
});

console.log("V5.9: aturan khusus bulan ini, target mingguan manual, penyesuaian kas");
const FB = defaultBudgetFor({ monthly_budget_target: 1500000, monthly_saving_target: 300000 });
const CTX = { userId: "u1", byId: "u1", today: "2026-11-15", nowIso: "2026-11-15T03:00:00.000Z", fallback: FB };
t("'hanya bulan ini': bulan ini memakai aturan khusus, bulan depan kembali ke dasar", () => {
  const cfg = applyBudgetChange(undefined, { monthlyBudget: 2500000, mandatorySavingsTarget: 500000, cycleStartDay: 1, rolloverPolicy: "split_choice", effectiveScope: "this_month_only" }, CTX);
  assert.equal(activeBudgetAt(cfg, "2026-11-20", FB).monthlyBudget, 2500000);
  assert.equal(activeBudgetAt(cfg, "2026-11-20", FB).isOverride, true);
  assert.equal(activeBudgetAt(cfg, "2026-12-03", FB).monthlyBudget, 1500000);
  assert.equal(activeBudgetAt(cfg, "2026-12-03", FB).isOverride, undefined);
  assert.equal(cfg.cycleStartDay, 1);
});
t("'semua bulan' menggantikan aturan khusus bulan ini dan berlaku seterusnya", () => {
  const a = applyBudgetChange(undefined, { monthlyBudget: 2500000, mandatorySavingsTarget: 500000, cycleStartDay: 1, rolloverPolicy: "split_choice", effectiveScope: "this_month_only" }, CTX);
  const b = applyBudgetChange(a, { monthlyBudget: 1800000, mandatorySavingsTarget: 300000, cycleStartDay: 1, rolloverPolicy: "split_choice", effectiveScope: "current_month" }, CTX);
  assert.equal(activeBudgetAt(b, "2026-11-20", FB).monthlyBudget, 1800000);
  assert.equal(activeBudgetAt(b, "2026-12-20", FB).monthlyBudget, 1800000);
  assert.equal(activeBudgetAt(b, "2026-11-20", FB).isOverride, undefined);
});
t("aturan khusus bulan lalu tetap ada saat mengubah bulan ini (dan maksimal 12 disimpan)", () => {
  let cfg: BudgetConfig | undefined;
  for (let m = 1; m <= 14; m++) {
    const day = "2026-" + String(Math.min(m, 12)).padStart(2, "0") + "-10";
    cfg = applyBudgetChange(cfg, { monthlyBudget: 1000000 + m, mandatorySavingsTarget: 100000, cycleStartDay: 1, rolloverPolicy: "split_choice", effectiveScope: "this_month_only" }, { ...CTX, today: m <= 12 ? day : "2027-0" + (m - 12) + "-10" });
  }
  assert.ok(Object.keys(cfg!.monthOverrides!).length <= 12);
  assert.equal(activeBudgetAt(cfg, "2027-02-11", FB).monthlyBudget, 1000014);
});
t("peringatan target lebih kecil dari yang terpakai berlaku untuk 'hanya bulan ini', tidak untuk bulan depan", () => {
  assert.ok(budgetChangeWarning({ scope: "this_month_only", newBudget: 100, spentThisCycle: 500 }));
  assert.ok(budgetChangeWarning({ scope: "current_month", newBudget: 100, spentThisCycle: 500 }));
  assert.equal(budgetChangeWarning({ scope: "next_month", newBudget: 100, spentThisCycle: 500 }), null);
});
t("mode mingguan: target bulanan boleh diisi sendiri, uang terbuka tetap dibatasi anggaran itu", () => {
  const cfg = applyBudgetChange(undefined, { monthlyBudget: 2000000, mandatorySavingsTarget: 200000, cycleStartDay: 1, rolloverPolicy: "split_choice", effectiveScope: "current_month", incomeMode: "weekly", weeklyAmount: 500000 }, CTX);
  const a = activeBudgetAt(cfg, "2026-11-30", FB);
  assert.equal(a.monthlyBudget, 2000000);
  assert.equal(a.weeklyAmount, 500000);
  assert.equal(unlockedBudget(a, 28), 2000000);
  assert.equal(unlockedBudget(a, 21), 2000000);
  assert.equal(unlockedBudget(a, 14), 1500000);
});
t("Cocokkan Saldo Nyata ikut masuk Kalkulasi Otomatis (uang hilang menambah terpakai, uang lebih mengurangi)", () => {
  const base = { id: "a", user_id: "u1", type: "adjustment" as const, category: "Selisih Kas", need_or_want: "want" as const, title: "x", is_itemized: false, points_earned: 0, xp_earned: 0, created_at: "x", items: [] };
  const run = (txs: unknown[]) => analyzeSpendingDetective({ transactions: txs as never, monthlyBudgetTarget: 1500000, monthlySavingTarget: 300000, userLevel: 1, referenceDateStr: "2026-11-15" });
  const none = run([]);
  const loss = run([{ ...base, total_amount: 40000, adjustmentDirection: "loss", transaction_date: "2026-11-15" }]);
  assert.equal(loss.totalSpentThisMonth, 40000);
  assert.equal(loss.adjustmentThisMonth, 40000);
  assert.equal(loss.remainingTotalBalanceThisMonth, none.remainingTotalBalanceThisMonth - 40000);
  assert.equal(loss.totalSpentThisWeek, 40000);
  assert.equal(loss.remainingWeeklyBudget, none.remainingWeeklyBudget - 40000);
  const exp = { ...base, type: "expense" as const, category: "Makan Pokok", need_or_want: "need" as const, total_amount: 100000, transaction_date: "2026-11-14" };
  const gain = run([exp, { ...base, id: "b", total_amount: 30000, adjustmentDirection: "gain", transaction_date: "2026-11-15" }]);
  assert.equal(gain.totalSpentThisMonth, 70000);
  // penyesuaian tidak menjadi "jajan hari ini" dan tidak mengubah skor harian
  assert.equal(loss.todayTotalSpend, 0);
});

console.log(`\n${pass} lulus, ${fail} gagal`);
if (fail) process.exit(1);

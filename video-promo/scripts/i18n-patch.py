import sys
base = 'src/scenes/'

def sub(path, pairs):
    s = open(base + path, encoding='utf8').read()
    for a, b in pairs:
        if a not in s:
            print("MISSING", path, "::", a[:70])
            continue
        s = s.replace(a, b)
    open(base + path, 'w', encoding='utf8').write(s)

# ---------- Scene 1
sub('Scene1Mystery.tsx', [
    ('import { At, Card, Chip, Kinetic, Receipt } from "../lib/ui";', 'import { At, Card, Chip, Kinetic, Receipt } from "../lib/ui";\nimport { useTx } from "../lib/lang";'),
    ('export const Scene1Mystery: React.FC = () => {\n  const frame = useCurrentFrame();', 'export const Scene1Mystery: React.FC = () => {\n  const frame = useCurrentFrame();\n  const tx = useTx();'),
    ('☕ Kopi & Jajan Tak Terduga', '☕ {tx("Kopi & Jajan Tak Terduga", "Surprise coffee & snacks")}'),
    ('words={["Uang", "Habis", "Tanpa", "Jejak?"]}', 'words={tx(["Uang", "Habis", "Tanpa", "Jejak?"], ["Money", "Gone,", "No", "Trace?"])}'),
])

# ---------- Scene 2
sub('Scene2Ledger.tsx', [
    ('import { breathe, clampOpts, ease, easeIO, money, rnd, useEnter } from "../lib/motion";', 'import { breathe, clampOpts, ease, easeIO, rnd, useEnter } from "../lib/motion";\nimport { useMoney, useTx } from "../lib/lang";'),
    ('export const Scene2Ledger: React.FC = () => {\n  const frame = useCurrentFrame();', 'export const Scene2Ledger: React.FC = () => {\n  const frame = useCurrentFrame();\n  const tx = useTx();\n  const money = useMoney();'),
    ('>Dompet Utama<', '>{tx("Dompet Utama", "Main Wallet")}<'),
    ('[["Tunai", C.matchaSoft, "💵"], ["Rekening", C.skySoft, "🏦"], ["E-Wallet", C.taroSoft, "📱"]]', '[[tx("Tunai", "Cash"), C.matchaSoft, "💵"], [tx("Rekening", "Bank"), C.skySoft, "🏦"], ["E-Wallet", C.taroSoft, "📱"]]'),
    ('>Aktivitas terbaru<', '>{tx("Aktivitas terbaru", "Recent activity")}<'),
    ('t="Ojek ke kampus" s="Transport · kemarin" a="-Rp 18.000"', 't={tx("Ojek ke kampus", "Ride to campus")} s={tx("Transport · kemarin", "Transport · yesterday")} a={`-${money(18000)}`}'),
    ('t="Alat tulis" s="Belanja · kemarin" a="-Rp 32.000"', 't={tx("Alat tulis", "Stationery")} s={tx("Belanja · kemarin", "Shopping · yesterday")} a={`-${money(32000)}`}'),
    ('t="Kopi susu" s="Makan · baru saja" a="-Rp 25.000"', 't={tx("Kopi susu", "Milk coffee")} s={tx("Makan · baru saja", "Food · just now")} a={`-${money(25000)}`}'),
    ('<PlusRecordIcon size={46} /> Catat', '<PlusRecordIcon size={46} /> {tx("Catat", "Log")}'),
    ('>Catat Pengeluaran<', '>{tx("Catat Pengeluaran", "Log Expense")}<'),
    ('[["Makan", <CatFoodIcon key="a" size={38} />], ["Transport", <CatTransportIcon key="b" size={38} />], ["Belanja", <CatShoppingIcon key="c" size={38} />]]', '[[tx("Makan", "Food"), <CatFoodIcon key="a" size={38} />], ["Transport", <CatTransportIcon key="b" size={38} />], [tx("Belanja", "Shopping"), <CatShoppingIcon key="c" size={38} />]]'),
    ('Catatan: Kopi susu ☕', '{tx("Catatan: Kopi susu ☕", "Note: Milk coffee ☕")}'),
    ('>Simpan</div>', '>{tx("Simpan", "Save")}</div>'),
    ('Level 7 · Petualang Hemat', 'Level 7 · {tx("Petualang Hemat", "Thrifty Explorer")}'),
    ('>+25 XP — Transaksi Tercatat!</Toast>', '>{tx("+25 XP · +10 Poin — Tercatat!", "+25 XP · +10 Points — Logged!")}</Toast>'),
    ('words={["Catat", "dalam", "hitungan", "detik."]}', 'words={tx(["Catat", "dalam", "hitungan", "detik."], ["Log", "it", "in", "seconds."])}'),
    ('["Tanpa kaku", "Hangat & tactile", "Anti ribet"]', 'tx(["Tanpa kaku", "Hangat & tactile", "Anti ribet"], ["Never stiff", "Warm & tactile", "Zero hassle"])'),
    ('<Bar value={xp} color={C.sky} h={34} />', '<Bar value={xp} color={C.sky} h={34} />\n                      {frame >= 156 && <Chip bg={C.honeySoft} size={26} style={{ marginTop: 14 }}><CoinRupiahIcon size={30} /> +10 {tx("Poin (Rp 10)", "Points (Rp 10)")}</Chip>}'),
])

# ---------- Scene 3
sub('Scene3Biome.tsx', [
    ('import { At, Burst, Card, Chip, Kinetic, Star } from "../lib/ui";', 'import { At, Burst, Card, Chip, Kinetic, Star } from "../lib/ui";\nimport { useTx } from "../lib/lang";'),
    ('export const Scene3Biome: React.FC = () => {\n  const frame = useCurrentFrame();', 'export const Scene3Biome: React.FC = () => {\n  const frame = useCurrentFrame();\n  const tx = useTx();'),
    ('Streak 14 Hari<br />Terjaga!', '{tx("Streak 14 Hari", "14-Day Streak")}<br />{tx("Terjaga!", "Kept Alive!")}'),
    ('>Kalender Streak<', '>{tx("Kalender Streak", "Streak Calendar")}<'),
    ('>Perisai Streak<', '>{tx("Perisai Streak", "Streak Shield")}<'),
    ('x2 aktif 🛡️', '{tx("x2 aktif", "x2 active")} 🛡️'),
    ('words={["Rupiahmu", "menghidupkan", "biome-mu!"]} size={88} start={8} color={C.ink} highlight={{ 2: "rgba(88,204,2,0.45)" }}', 'words={tx(["Rajin", "catat,", "biome-mu", "tumbuh!"], ["Keep", "logging,", "your", "biome", "grows!"])} size={88} start={8} color={C.ink} highlight={tx({ 3: "rgba(88,204,2,0.45)" }, { 4: "rgba(88,204,2,0.45)" })}'),
])

# ---------- Scene 4
sub('Scene4Detective.tsx', [
    ('import { At, Bar, Burst, Card, Chip, Kinetic } from "../lib/ui";', 'import { At, Bar, Burst, Card, Chip, Kinetic } from "../lib/ui";\nimport { useMoney, useTx } from "../lib/lang";'),
    ('import { breathe, clampOpts, ease, easeIO, money, rnd, useEnter } from "../lib/motion";', 'import { breathe, clampOpts, ease, easeIO, rnd, useEnter } from "../lib/motion";'),
    ('const ROWS = [\n  { t: "Kopi Kenangan", s: "6× minggu ini", a: 180000, flag: true },\n  { t: "Top-up game", s: "4× tengah malam", a: 120000, flag: true },\n  { t: "Makan siang kantin", s: "rutin", a: 95000, flag: false },\n  { t: "Langganan streaming", s: "bulanan", a: 54000, flag: false },\n  { t: "Ojek online", s: "rutin", a: 66000, flag: false },\n];\n', ''),
    ('export const Scene4Detective: React.FC = () => {\n  const frame = useCurrentFrame();', 'export const Scene4Detective: React.FC = () => {\n  const frame = useCurrentFrame();\n  const tx = useTx();\n  const money = useMoney();\n  const ROWS = [\n    { t: "Kopi Kenangan", s: tx("6× minggu ini", "6× this week"), a: 180000, flag: true },\n    { t: tx("Top-up game", "Game top-up"), s: tx("4× tengah malam", "4× at midnight"), a: 120000, flag: true },\n    { t: tx("Makan siang kantin", "Canteen lunch"), s: tx("rutin", "regular"), a: 95000, flag: false },\n    { t: tx("Langganan streaming", "Streaming plan"), s: tx("bulanan", "monthly"), a: 54000, flag: false },\n    { t: tx("Ojek online", "Ride-hailing"), s: tx("rutin", "regular"), a: 66000, flag: false },\n  ];'),
    ('>BERKAS #0914<', '>{tx("BERKAS", "CASE")} #0914<'),
    ('Spending Detective · Pemindaian Pola', 'Spending Detective · {tx("Pemindaian Pola", "Pattern Scan")}'),
    ('`⚠ bocor halus · ${r.s}`', '`⚠ ${tx("bocor halus", "small leak")} · ${r.s}`'),
    ('>Anggaran Jajan<', '>{tx("Anggaran Jajan", "Snack Budget")}<'),
    ('{Math.round(barVal * 100)}% terpakai</span><span>batas Rp 600.000</span>', '{Math.round(barVal * 100)}% {tx("terpakai", "used")}</span><span>{tx("batas", "limit")} {money(600000)}</span>'),
    ('>Brankas Tabungan<', '>{tx("Brankas Tabungan", "Savings Vault")}<'),
    ('+{money(180000)} terselamatkan', '+{money(180000)} {tx("terselamatkan", "saved")}'),
    ('words={["Kebocoran", "halus?", "Detektif", "tahu."]}', 'words={tx(["Kebocoran", "halus?", "Detektif", "tahu."], ["Tiny", "leaks?", "The", "Detective", "knows."])}'),
    ('highlight={{ 1: "rgba(255,75,75,0.35)", 3: "rgba(88,204,2,0.45)" }}', 'highlight={tx({ 1: "rgba(255,75,75,0.35)", 3: "rgba(88,204,2,0.45)" }, { 1: "rgba(255,75,75,0.35)", 4: "rgba(88,204,2,0.45)" })}'),
])

# ---------- Finale (renamed to Scene8Finale)
import os
if os.path.exists(base + 'Scene6Finale.tsx'):
    os.replace(base + 'Scene6Finale.tsx', base + 'Scene8Finale.tsx')
sub('Scene8Finale.tsx', [
    ('export const Scene6Finale', 'export const Scene8Finale'),
    ('import { At, Burst, Chip, Kinetic, Star } from "../lib/ui";', 'import { At, Burst, Chip, Kinetic, Star } from "../lib/ui";\nimport { useTx } from "../lib/lang";'),
    ('export const Scene8Finale: React.FC = () => {\n  const frame = useCurrentFrame();', 'export const Scene8Finale: React.FC = () => {\n  const frame = useCurrentFrame();\n  const tx = useTx();'),
    ('words={["Kelola", "Uang.", "Hidupkan", "Dunia", "Finansialmu."]}', 'words={tx(["Kelola", "Uang.", "Hidupkan", "Dunia", "Finansialmu."], ["Manage", "Money.", "Bring", "Your", "Finances", "Alive."])}'),
    ('highlight={{ 2: "rgba(88,204,2,0.4)" }}', 'highlight={tx({ 2: "rgba(88,204,2,0.4)" }, { 3: "rgba(88,204,2,0.4)" })}'),
    ('["Cozy Anti-Slop UI", "Spending Detective", "Living Biome", "Family & Arcade Mode"]', 'tx(["Catat & Biome", "Arcade Anak", "Panel Orang Tua", "Beranda Keluarga"], ["Log & Biome", "Kids Arcade", "Parent Panel", "Family Home"])'),
])
print("patched")

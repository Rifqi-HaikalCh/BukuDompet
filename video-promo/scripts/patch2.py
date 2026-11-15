def sub(path, pairs):
    s = open(path, encoding='utf8').read()
    for a, b in pairs:
        if a not in s:
            print("MISSING", path, "::", a[:60]); continue
        s = s.replace(a, b)
    open(path, 'w', encoding='utf8').write(s)

sub('src/lib/ui.tsx', [
 ('export const Toast: React.FC<{ at: number; children: React.ReactNode; icon?: React.ReactNode; accent?: string; x?: number; y?: number }> = ({\n  at, children, icon, accent = C.matcha, x = 0, y = 0,\n}) => {\n  const { style } = useEnter(at, { y: -80, rotateX: 30, cfg: "bounce" });',
  'export const Toast: React.FC<{ at: number; children: React.ReactNode; icon?: React.ReactNode; accent?: string; x?: number; y?: number; until?: number }> = ({\n  at, children, icon, accent = C.matcha, x = 0, y = 0, until,\n}) => {\n  const { style } = useEnter(at, { y: -80, rotateX: 30, cfg: "bounce", exitAt: until, exitDur: 10 });'),
])
sub('src/lib/Celebrate.tsx', [
 ('background: `rgba(61,53,46,${dim})`', 'background: `rgba(58,32,96,${dim})`'),
 ('* 0.55 * out;', '* 0.82 * out;'),
 ('fill={i % 2 ? "rgba(255,200,0,0.38)" : "rgba(255,255,255,0.28)"}', 'fill={i % 2 ? "rgba(255,200,0,0.5)" : "rgba(255,255,255,0.22)"}'),
])
sub('src/scenes/Scene5Arcade.tsx', [('glyph: "coin", title: tx("Jago Uang", "Money Whiz")', 'glyph: "piggy", title: tx("Jago Uang", "Money Whiz")')])
sub('src/scenes/Scene6Points.tsx', [
 ('<Toast at={128} x={880} y={140}', '<Toast at={128} until={176} x={60} y={880}'),
 ('<div style={{ width: 340, margin: "0 auto", transform:', '<div style={{ width: 400, margin: "-18px auto 0", transform:'),
])
sub('src/scenes/Scene7FamilyHome.tsx', [
 ('<Toast at={FAMILY_CLICKS.cheer1 + 6} x={110} y={110}', '<Toast at={FAMILY_CLICKS.cheer1 + 6} until={140} x={1400} y={44}'),
 ('{tx("Semangat terkirim! +5 Poin", "Cheer sent! +5 Points")}', '{tx("+5 Poin terkirim!", "+5 Points sent!")}'),
 ('const op = (v: number) => 0.45 + 0.55 * v;', 'const op = (v: number) => 0.6 + 0.4 * v;'),
 ('<div style={{ width: 150, margin: "0 auto", marginBottom: -6,', '<div style={{ width: p.rank === 1 ? 230 : 200, margin: "0 auto", marginBottom: -10,'),
])
sub('src/scenes/Scene2Ledger.tsx', [('<At x={1090} y={780} w={640}>', '<At x={1090} y={780} w={600}>')])

def sub(path, pairs):
    s = open(path, encoding='utf8').read()
    for a, b in pairs:
        if a not in s:
            print("MISSING", path, "::", a[:60]); continue
        s = s.replace(a, b)
    open(path, 'w', encoding='utf8').write(s)
sub('src/lib/Celebrate.tsx', [
 ('cx = 960, cy = 520, medals', 'cx = 960, cy = 470, medals'),
 ('top: cy + 330, width: 1040', 'top: cy + 290, width: 1040'),
])
sub('src/scenes/Scene7FamilyHome.tsx', [
 ('<div key={p.n} style={{ flex: 1, textAlign: "center" }}>', '<div key={p.n} style={{ flex: "1 1 0", minWidth: 0, textAlign: "center" }}>'),
 ('<div style={{ width: p.rank === 1 ? 230 : 200, margin: "0 auto", marginBottom: -10, transform: `translateY(${(1 - rise) * 160 - (p.rank === 1 ? Math.abs(Math.sin(frame / 7)) * 14 : 0)}px)`, opacity: rise }}>',
  '<div style={{ width: "100%", marginBottom: 6, transform: `translateY(${(1 - rise) * 160 - (p.rank === 1 ? Math.abs(Math.sin(frame / 7)) * 14 : 0)}px) scale(${p.rank === 1 ? 1.5 : 1.25})`, transformOrigin: "50% 100%", opacity: rise }}>'),
])

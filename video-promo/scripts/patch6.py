p = 'src/scenes/Scene7FamilyHome.tsx'
s = open(p, encoding='utf8').read()
a = '{p.rank === 1 && <div style={{ fontSize: 56, marginBottom: -14, transform: `rotate(${breathe(frame, 8, 10)}deg)` }}>👑</div>}'
b = '{p.rank === 1 && <div style={{ position: "absolute", left: "50%", top: "21%", zIndex: 5, fontSize: 38, lineHeight: 1, transform: `translateX(-50%) rotate(${breathe(frame, 8, 10)}deg)` }}>👑</div>}'
print("found" if a in s else "MISSING")
s = s.replace(a, b)
open(p, 'w', encoding='utf8').write(s)

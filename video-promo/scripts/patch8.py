p = 'src/lib/AdventurePath.tsx'
s = open(p, encoding='utf8').read()
for a, b in [
  ('top: 560 + hopY * 0.7 + breathe(f, 3, 8), width: 290', 'top: 740 + hopY * 0.7 + breathe(f, 3, 8), width: 290'),
  ('left: 370, top: 520 + hopY, width: 380', 'left: 370, top: 730 + hopY, width: 380'),
  ('left: 560 - 190, top: 520 - sinceLand * 1.2', 'left: 560 - 190, top: 600 - sinceLand * 1.2'),
  ('x={560} y={760} count', 'x={560} y={900} count'),
]:
    print("ok" if a in s else "MISSING", a[:30])
    s = s.replace(a, b)
open(p, 'w', encoding='utf8').write(s)

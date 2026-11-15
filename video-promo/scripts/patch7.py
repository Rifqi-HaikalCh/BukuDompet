p = 'src/scenes/Scene6Points.tsx'
s = open(p, encoding='utf8').read()
for a, b in [
  ('fontFamily: FONT.display, fontWeight: 700, fontSize: 32, color: C.ink }}>{tx("Tiket Tukar Emas", "Golden Cashout Ticket")}', 'fontFamily: FONT.display, fontWeight: 700, fontSize: 27, color: C.ink, whiteSpace: "nowrap" }}>{tx("Tiket Tukar Emas", "Golden Cashout Ticket")}'),
  ('const aOp = 0.42 + 0.58 *', 'const aOp = 0.6 + 0.4 *'),
  ('const bOp = frame < 150 ? 0.42 * ease(frame, 40, 54) : 0.42 + 0.58 * ease(frame, 150, 162);', 'const bOp = frame < 150 ? 0.6 * ease(frame, 40, 54) : 0.6 + 0.4 * ease(frame, 150, 162);'),
]:
    print("ok" if a in s else "MISSING", a[:40])
    s = s.replace(a, b)
open(p, 'w', encoding='utf8').write(s)

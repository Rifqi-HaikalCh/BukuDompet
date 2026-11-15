import re, json

p = 'src/scenes/Scene6Points.tsx'
s = open(p, encoding='utf8').read()

s = s.replace('export const POINTS_CLICKS = { approve: 120, hat: 168, tee: 194 } as const;',
'''export const POINTS_CLICKS = { approve: 120 } as const;
export const EQUIPS = [
  { at: 150, slot: "head", id: "head_straw_hat", price: 400 },
  { at: 164, slot: "outfit", id: "outfit_tee", price: 500 },
  { at: 178, slot: "head", id: "head_pastel_ribbon", price: 900 },
  { at: 192, slot: "outfit", id: "outfit_knit_sweater", price: 1100 },
  { at: 206, slot: "neck", id: "neck_knit_scarf", price: 800 },
  { at: 220, slot: "face", id: "face_round_glasses", price: 0 },
  { at: 230, slot: "aura", id: "aura_pink_hearts", price: 0 },
  { at: 240, slot: "background", id: "bg_picnic_park", price: 0 },
] as const;
const TILE = { x0: 1046, y0: 612, w: 190, h: 170, gx: 14, gy: 14 };
const tileCenter = (i: number) => ({ x: TILE.x0 + (i % 4) * (TILE.w + TILE.gx) + TILE.w / 2, y: TILE.y0 + Math.floor(i / 4) * (TILE.h + TILE.gy) + TILE.h / 2 });''')

old = re.search(r'  const bal = interpolate\(.*?\);\n', s, re.S).group(0)
new = '''  const balKeys: [number, number][] = [[0, 4500], [10, 4500], [18, 4535], [26, 4535], [34, 4595], [42, 4595], [50, 4645], [122, 4645], [134, 4145]];
  let running = 4145;
  EQUIPS.forEach((q) => { balKeys.push([q.at, running]); running -= q.price; balKeys.push([q.at + 8, running]); });
  const bal = interpolate(frame, balKeys.map((k) => k[0]), balKeys.map((k) => k[1]), { ...clampOpts, easing: Easing.bezier(0.2, 0.8, 0.2, 1) });
'''
s = s.replace(old, new)

s = re.sub(r'  const hatOn = .*?  if \(teeOn\) eq\.outfit = "outfit_tee";\n', '''  const equipped = (q: (typeof EQUIPS)[number]) => frame >= q.at && !EQUIPS.some((o) => o.slot === q.slot && o.at > q.at && frame >= o.at);
  const eq: Record<string, string> = {};
  EQUIPS.forEach((q) => { if (frame >= q.at) eq[q.slot] = q.id; });
  const lastEquip = EQUIPS.filter((q) => frame >= q.at).slice(-1)[0];
  const hop = lastEquip ? Math.max(0, 1 - (frame - lastEquip.at) / 14) * Math.abs(Math.sin((frame - lastEquip.at) / 2.2)) * 46 : 0;
  const spin = lastEquip ? Math.max(0, 1 - (frame - lastEquip.at) / 12) * 14 * Math.sin((frame - lastEquip.at) / 1.6) : 0;
  const names: Record<string, [string, string]> = {
    head_straw_hat: ["Topi Jerami", "Straw Hat"], outfit_tee: ["Kaos Polos", "Plain Tee"], head_pastel_ribbon: ["Pita Pastel", "Pastel Ribbon"],
    outfit_knit_sweater: ["Sweater Rajut", "Knit Sweater"], neck_knit_scarf: ["Syal Rajut", "Knit Scarf"], face_round_glasses: ["Kacamata", "Round Glasses"],
    aura_pink_hearts: ["Aura Hati", "Heart Aura"], bg_picnic_park: ["Taman Piknik", "Picnic Park"],
  };
''', s, flags=re.S)

start = s.index('                <div style={{ display: "flex", gap: 26 }}>\n                  <div style={{ flex: "0 0 400px" }}>')
end = s.index('            </At>\n            <Burst at={POINTS_CLICKS.hat + 2}')
newB = '''                <div style={{ display: "flex", gap: 26 }}>
                  <div style={{ flex: "0 0 400px" }}>
                    <Card bg={C.white} lip={C.peachLip} style={{ height: 380, padding: 10, position: "relative", overflow: "hidden" }}>
                      {eq.background && <div style={{ position: "absolute", inset: 0, background: "linear-gradient(#DFF3FF, #EFFBE6 60%, #B5E889 60%)", opacity: 0.9 }} />}
                      <div style={{ position: "relative", width: 400, margin: "-18px auto 0", transform: `translateY(${-hop}px) rotate(${spin}deg)`, transformOrigin: "50% 90%" }}>
                        <CustomizablePetAvatar species="red_panda" stage={3} mood="happy" equippedAccessories={eq} className="w-full" />
                      </div>
                      <div style={{ position: "absolute", left: 14, bottom: 12, opacity: lastEquip ? 1 : 0 }}>
                        <Chip bg={C.matcha} color={C.white} size={22}>✓ {lastEquip ? tx(names[lastEquip.id][0], names[lastEquip.id][1]) : ""}</Chip>
                      </div>
                    </Card>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: `repeat(4, ${TILE.w}px)`, gap: `${TILE.gy}px ${TILE.gx}px`, alignContent: "start" }}>
                    {EQUIPS.map((q, i) => {
                      const e = useEnter(148 + i * 3, { y: 36, rotateX: -35, cfg: "bounce" });
                      const on = equipped(q);
                      const press = frame >= q.at - 1 && frame < q.at + 6;
                      return (
                        <div key={q.id} style={e.style}>
                          <div style={{ height: TILE.h, textAlign: "center", padding: "8px 6px", borderRadius: 24, border: `3px solid ${on ? C.matchaLip : C.ink}`, borderBottomWidth: press ? 3 : 8, background: on ? C.matchaSoft : C.white, transform: `translateY(${press ? 5 : 0}px) scale(${press ? 0.97 : 1})` }}>
                            <div style={{ width: 84, height: 84, margin: "0 auto" }}><AccessoryPreviewIcon accessoryId={q.id} className="w-full h-full" /></div>
                            <div style={{ fontFamily: FONT.body, fontWeight: 800, fontSize: 19, color: C.ink, lineHeight: 1.1, margin: "4px 0 6px" }}>{tx(names[q.id][0], names[q.id][1])}</div>
                            {on ? <Chip bg={C.matcha} color={C.white} size={18} style={{ padding: "2px 12px" }}>✓ {tx("Terpakai", "Worn")}</Chip> : <Chip bg={q.price ? C.honeySoft : C.taroSoft} size={18} style={{ padding: "2px 12px" }}>{q.price ? q.price : tx("Hadiah", "Gift")}</Chip>}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
'''
s = s[:start] + newB + s[end:]

s = re.sub(r'            <Burst at=\{POINTS_CLICKS\.hat \+ 2\}.*?\n            <Burst at=\{POINTS_CLICKS\.tee \+ 2\}.*?\n', '''            {EQUIPS.map((q, i) => <Burst key={q.id} at={q.at} x={820} y={780} count={16} life={34} spread={260} colors={[[C.peach, C.honey, C.white], [C.taro, C.sky, C.white], [C.matcha, C.honey, C.white]][i % 3]} />)}
''', s, flags=re.S)
cur = re.search(r'        <Cursor\n          pts=\{\[.*?clicks=\{\[.*?\]\}\n        />', s, re.S).group(0)
newcur = '''        <Cursor
          pts={[
            { f: 70, x: 400, y: 700 },
            { f: 100, x: 1010, y: 520 },
            { f: POINTS_CLICKS.approve - 2, x: 1130, y: 480 },
            { f: 140, x: 1300, y: 640 },
            ...EQUIPS.map((q, i) => ({ f: q.at - 1, x: tileCenter(i).x + 20, y: tileCenter(i).y + 20 })),
            { f: 250, x: 1500, y: 900 },
          ]}
          clicks={[POINTS_CLICKS.approve, ...EQUIPS.map((q) => q.at)]}
        />'''
s = s.replace(cur, newcur)
open(p, 'w', encoding='utf8').write(s)

p = 'src/Promo.tsx'
s = open(p, encoding='utf8').read()
s = s.replace('import { Scene6Points, POINTS_CLICKS }', 'import { Scene6Points, POINTS_CLICKS, EQUIPS }')
a = s.index('  { f: S[5] + POINTS_CLICKS.hat, src: mouseClick')
b = s.index('  // S7')
s = s[:a] + '  ...EQUIPS.flatMap((q) => [\n    { f: S[5] + q.at, src: mouseClick, vol: 0.45 },\n    { f: S[5] + q.at + 2, src: a("sfx-sparkle-equip.mp3"), vol: 0.55 },\n  ]),\n' + s[b:]
open(p, 'w', encoding='utf8').write(s)

p = 'src/lib/theme.ts'
s = open(p, encoding='utf8').read()
s = s.replace('TOTAL = 1860', 'TOTAL = 1920')
s = s.replace('{ from: 390, len: 270 },\n  { from: 660, len: 240 },\n  { from: 900, len: 270 },\n  { from: 1170, len: 240 },\n  { from: 1410, len: 270 },\n  { from: 1680, len: 180 },',
              '{ from: 390, len: 330 },\n  { from: 720, len: 240 },\n  { from: 960, len: 270 },\n  { from: 1230, len: 240 },\n  { from: 1470, len: 270 },\n  { from: 1740, len: 180 },')
open(p, 'w', encoding='utf8').write(s)

p = 'scripts/gen-bgm.mjs'
s = open(p, encoding='utf8').read().replace('const DUR = 64;', 'const DUR = 66;')
open(p, 'w', encoding='utf8').write(s)

p = 'src/lib/vo.json'
v = json.load(open(p, encoding='utf8'))
v['id'][2] = "Rajin mencatat membuat biome-mu tumbuh. Jaga streak harian, rawat Mochi dan pet kesayanganmu, lalu melangkah makin jauh: setiap pijakan menyimpan hadiah!"
v['en'][2] = "Keep logging and your biome grows. Protect your daily streak, look after Mochi and your pet, then walk further: every stepping stone hides a reward!"
json.dump(v, open(p, 'w', encoding='utf8'), ensure_ascii=False, indent=2)

p = 'scripts/gen-audio.mjs'
s = open(p, encoding='utf8').read()
s = s.replace('if (!force && existsSync(file)) return console.log("skip", lang, i + 1);',
              'const only = process.env.ONLY ? process.env.ONLY.split(",").map(Number) : null;\n  if (only ? !only.includes(i + 1) : (!force && existsSync(file))) return console.log("skip", lang, i + 1);')
open(p, 'w', encoding='utf8').write(s)
print("ok")

p='src/scenes/Scene3Biome.tsx'
s=open(p,encoding='utf8').read()
s=s.replace('      <Stage>\n','      <AbsoluteFill style={{ opacity: 1 - ease(frame, 122, 142) }}>\n      <Stage>\n',1)
s=s.replace('      </Stage>\n','      </Stage>\n      </AbsoluteFill>\n      <AdventurePath f={frame - PB} tx={tx} opacity={ease(frame, 126, 146)} />\n',1)
s=s.replace('exitAt={252} />\n      </Caption>','exitAt={118} />\n      </Caption>\n      <Caption x={100} y={34} w={1250} vy={190}>\n        <Kinetic words={tx(["Makin", "jauh", "melangkah,", "makin", "banyak", "hadiah!"], ["Walk", "further,", "unlock", "more", "rewards!"])} size={80} start={PB + 14} color={C.ink} highlight={tx<Record<number, string>>({ 5: "rgba(255,200,0,0.6)" }, { 4: "rgba(255,200,0,0.6)" })} exitAt={PB + 205} />\n      </Caption>',1)
s=s.replace('import { useTx } from "../lib/lang";','import { useTx } from "../lib/lang";\nimport { AdventurePath } from "../lib/AdventurePath";\n\nconst PB = 136; // frame at which the Adventure Path phase begins',1)
open(p,'w',encoding='utf8').write(s)

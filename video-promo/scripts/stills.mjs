// Bundles once and renders verification stills: node scripts/stills.mjs [compId] frame1,frame2,...
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import { enableTailwind } from "@remotion/tailwind-v4";
import path from "node:path";
import { mkdirSync } from "node:fs";

const id = process.argv[2] ?? "BukuDompetPromo";
const frames = (process.argv[3] ?? "100,340,540,810,1020,1280").split(",").map(Number);
const root = process.cwd();
const here = (p) => path.resolve(root, p);
const serveUrl = await bundle({
  entryPoint: here("src/index.ts"),
  webpackOverride: (c) => {
    const cfg = enableTailwind(c);
    return {
      ...cfg,
      resolve: {
        ...cfg.resolve,
        modules: [here("node_modules"), here("../node_modules"), "node_modules"],
        alias: {
          ...(cfg.resolve?.alias ?? {}),
          "@": here("../src"),
          react: here("node_modules/react"),
          "react-dom": here("node_modules/react-dom"),
          "framer-motion": here("src/lib/shims/framer-motion.tsx"),
        },
      },
    };
  },
});
const comp = await selectComposition({ serveUrl, id });
mkdirSync(here("out/stills"), { recursive: true });
for (const f of frames) {
  const output = here(`out/stills/${id}-${String(f).padStart(4, "0")}.png`);
  await renderStill({ composition: comp, serveUrl, frame: f, output, imageFormat: "png" });
  console.log("still", f, output);
}

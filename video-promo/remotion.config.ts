import { Config } from "@remotion/cli/config";
import { enableTailwind } from "@remotion/tailwind-v4";
import path from "node:path";

Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);
Config.setConcurrency(2);

const here = (p: string) => path.resolve(process.cwd(), p);

Config.overrideWebpackConfig((current) => {
  const cfg = enableTailwind(current);
  return {
    ...cfg,
    resolve: {
      ...cfg.resolve,
      // Prefer video-promo's own node_modules, fall back to the app's (for ../src imports).
      modules: [here("node_modules"), here("../node_modules"), "node_modules"],
      alias: {
        ...(cfg.resolve?.alias ?? {}),
        "@": here("../src"),
        // One React instance only (the app in ../ has its own copy).
        react: here("node_modules/react"),
        "react-dom": here("node_modules/react-dom"),
        // Deterministic, frame-driven stand-in for framer-motion (real-time animation can't be rendered).
        "framer-motion": here("src/lib/shims/framer-motion.tsx"),
      },
    },
  };
});

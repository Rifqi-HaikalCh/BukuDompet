import React from "react";
import { Composition } from "remotion";
import { BukuDompetPromo } from "./Promo";
import { FPS, TOTAL } from "./lib/theme";

export const RemotionRoot: React.FC = () => (
  <>
    {/* 16:9 landscape — Bahasa Indonesia / British English */}
    <Composition id="PromoID" component={BukuDompetPromo} defaultProps={{ lang: "id" as const }} durationInFrames={TOTAL} fps={FPS} width={1920} height={1080} />
    <Composition id="PromoEN" component={BukuDompetPromo} defaultProps={{ lang: "en" as const }} durationInFrames={TOTAL} fps={FPS} width={1920} height={1080} />
    {/* 9:16 vertical (adaptive stage + re-flowed captions) */}
    <Composition id="PromoID-Vertical" component={BukuDompetPromo} defaultProps={{ lang: "id" as const }} durationInFrames={TOTAL} fps={FPS} width={1080} height={1920} />
    <Composition id="PromoEN-Vertical" component={BukuDompetPromo} defaultProps={{ lang: "en" as const }} durationInFrames={TOTAL} fps={FPS} width={1080} height={1920} />
  </>
);

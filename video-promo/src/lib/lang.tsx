import React, { createContext, useContext } from "react";

export type Lang = "id" | "en";
const LangCtx = createContext<Lang>("id");

export const LangProvider: React.FC<{ lang: Lang; children: React.ReactNode }> = ({ lang, children }) => (
  <LangCtx.Provider value={lang}>{children}</LangCtx.Provider>
);

export const useLang = () => useContext(LangCtx);

/** Inline translator: tx("Catat", "Log"). */
export const useTx = () => {
  const lang = useLang();
  return <T,>(id: T, en: T): T => (lang === "id" ? id : en);
};

/** Rupiah formatting per language (id: Rp 1.250 · en: Rp 1,250). */
export const useMoney = () => {
  const lang = useLang();
  return (n: number) => "Rp " + Math.round(n).toLocaleString(lang === "id" ? "id-ID" : "en-US");
};
export const useNum = () => {
  const lang = useLang();
  return (n: number) => Math.round(n).toLocaleString(lang === "id" ? "id-ID" : "en-US");
};

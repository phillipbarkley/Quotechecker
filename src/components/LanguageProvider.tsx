"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { t, type CopyKey, type Lang } from "@/lib/i18n";

const LanguageContext = createContext<{
  lang: Lang;
  setLang: (lang: Lang) => void;
  tx: (key: CopyKey) => string;
}>({
  lang: "en",
  setLang: () => undefined,
  tx: (key) => t("en", key),
});

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");

  useEffect(() => {
    const stored = window.localStorage.getItem("qc_lang");
    if (stored === "es" || stored === "en") setLangState(stored);
  }, []);

  const value = useMemo(
    () => ({
      lang,
      setLang: (next: Lang) => {
        setLangState(next);
        window.localStorage.setItem("qc_lang", next);
      },
      tx: (key: CopyKey) => t(lang, key),
    }),
    [lang],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLang() {
  return useContext(LanguageContext);
}

import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  translations,
  type InterfaceLanguage,
  type TranslationKey,
} from "./translations.js";

export const INTERFACE_LANGUAGE_STORAGE_KEY = "brm.interface-language";

function readInitialLanguage(): InterfaceLanguage {
  try {
    const saved = window.localStorage.getItem(INTERFACE_LANGUAGE_STORAGE_KEY);
    return saved === "zh-CN" || saved === "en" ? saved : "zh-CN";
  } catch {
    return "zh-CN";
  }
}

interface InterfaceLanguageContextValue {
  readonly language: InterfaceLanguage;
  readonly setLanguage: (language: InterfaceLanguage) => void;
  readonly t: (key: TranslationKey) => string;
}

const defaultContext: InterfaceLanguageContextValue = {
  language: "zh-CN",
  setLanguage: () => undefined,
  t: (key) => {
    const zhValue = translations["zh-CN"][key];
    return typeof zhValue === "string" && zhValue.trim().length > 0
      ? zhValue
      : "";
  },
};

const InterfaceLanguageContext =
  createContext<InterfaceLanguageContextValue>(defaultContext);

export function InterfaceLanguageProvider({
  children,
}: {
  readonly children: ReactNode;
}) {
  const [language, setLanguageState] =
    useState<InterfaceLanguage>(readInitialLanguage);

  const setLanguage = (nextLanguage: InterfaceLanguage) => {
    setLanguageState(nextLanguage);
    try {
      window.localStorage.setItem(
        INTERFACE_LANGUAGE_STORAGE_KEY,
        nextLanguage,
      );
    } catch {
      // The in-memory language still works when storage is unavailable.
    }
  };

  const value = useMemo<InterfaceLanguageContextValue>(() => ({
    language,
    setLanguage,
    t: (key) => {
      const activeValue = translations[language][key];
      if (typeof activeValue === "string" && activeValue.trim().length > 0) {
        return activeValue;
      }
      const zhValue = translations["zh-CN"][key];
      return typeof zhValue === "string" && zhValue.trim().length > 0
        ? zhValue
        : "";
    },
  }), [language]);

  return (
    <InterfaceLanguageContext.Provider value={value}>
      {children}
    </InterfaceLanguageContext.Provider>
  );
}

export function useInterfaceLanguage(): InterfaceLanguageContextValue {
  return useContext(InterfaceLanguageContext);
}

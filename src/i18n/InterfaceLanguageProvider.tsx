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
  readonly t: (
    key: TranslationKey,
    params?: Readonly<Record<string, string | number>>,
  ) => string;
}

function translate(
  key: TranslationKey,
  language: InterfaceLanguage,
  params?: Readonly<Record<string, string | number>>,
): string {
  const template = translations[language][key];
  if (typeof template !== "string" || template.trim().length === 0) {
    const fallback = translations["zh-CN"][key];
    if (typeof fallback !== "string" || fallback.trim().length === 0) {
      return "";
    }
    return interpolate(fallback, params);
  }
  return interpolate(template, params);
}

function interpolate(
  template: string,
  params?: Readonly<Record<string, string | number>>,
): string {
  if (!params) return template;
  return Object.entries(params).reduce(
    (value, [name, replacement]) =>
      value.replaceAll(`{${name}}`, String(replacement)),
    template,
  );
}

const defaultContext: InterfaceLanguageContextValue = {
  language: "zh-CN",
  setLanguage: () => undefined,
  t: (key, params) => translate(key, "zh-CN", params),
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
    t: (key, params) => translate(key, language, params),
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

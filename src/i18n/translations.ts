export type InterfaceLanguage = "zh-CN" | "en";

import zhCNJson from "./locales/zh-CN.json" with { type: "json" };
import enJson from "./locales/en.json" with { type: "json" };

export const interfaceLanguages = {
  "zh-CN": "简体中文",
  en: "English",
} as const satisfies Record<InterfaceLanguage, string>;

export type TranslationKey = keyof typeof zhCNJson;

export const translations = {
  "zh-CN": zhCNJson,
  en: enJson,
} satisfies Record<InterfaceLanguage, Record<TranslationKey, string>>;

/** @vitest-environment jsdom */
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  INTERFACE_LANGUAGE_STORAGE_KEY,
  InterfaceLanguageProvider,
  useInterfaceLanguage,
} from "../../src/i18n/InterfaceLanguageProvider.js";
import {
  translations,
  type InterfaceLanguage,
  type TranslationKey,
} from "../../src/i18n/translations.js";
import Ajv2020 from "ajv/dist/2020.js";
import zhCN from "../../src/i18n/locales/zh-CN.json";
import en from "../../src/i18n/locales/en.json";
import translationSchema from "../../src/i18n/schema/translations.schema.json";
import zhCNRaw from "../../src/i18n/locales/zh-CN.json?raw";
import enRaw from "../../src/i18n/locales/en.json?raw";

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  vi.restoreAllMocks();
});

function LanguageProbe() {
  const { language, setLanguage, t } = useInterfaceLanguage();
  return (
    <div>
      <span>{language}</span>
      <span>{t("settings.title")}</span>
      <button type="button" onClick={() => setLanguage("en")}>English</button>
      <button type="button" onClick={() => setLanguage("zh-CN")}>中文</button>
    </div>
  );
}

const BASELINE_ZH_CN = {
  "settings.title": "设置",
  "settings.bibleVersions": "圣经版本管理",
  "settings.interface": "界面管理",
  "interface.title": "界面管理",
  "interface.language": "界面语言",
  "interface.zhCN": "简体中文",
  "interface.en": "English",
  "interface.close": "关闭",
  "toolbar.left": "左侧",
  "toolbar.right": "右侧",
  "toolbar.back": "后退",
  "toolbar.forward": "前进",
  "toolbar.history": "历史记录",
  "toolbar.swap": "交换",
  "toolbar.structure": "结构",
  "toolbar.fingerprintAnalysis": "指纹分析",
  "toolbar.controls": "阅读与比较工具栏",
  "toolbar.baseGroup": "物理比较基准",
  "toolbar.leftBaseAria": "左侧比较基准",
  "toolbar.rightBaseAria": "右侧比较基准",
  "history.backAria": "比较历史后退",
  "history.forwardAria": "比较历史前进",
  "history.entriesAria": "比较历史条目",
  "history.entryAria": "历史条目",
  "history.current": "当前",
  "workspace.brand": "圣经研究平台",
} as const;

const BASELINE_EN = {
  "settings.title": "Settings",
  "settings.bibleVersions": "Bible Version Management",
  "settings.interface": "Interface Settings",
  "interface.title": "Interface Settings",
  "interface.language": "Interface language",
  "interface.zhCN": "Simplified Chinese",
  "interface.en": "English",
  "interface.close": "Close",
  "toolbar.left": "Left",
  "toolbar.right": "Right",
  "toolbar.back": "Back",
  "toolbar.forward": "Forward",
  "toolbar.history": "History",
  "toolbar.swap": "Swap",
  "toolbar.structure": "Structure",
  "toolbar.fingerprintAnalysis": "Fingerprint analysis",
  "toolbar.controls": "Reading and comparison toolbar",
  "toolbar.baseGroup": "Physical comparison base",
  "toolbar.leftBaseAria": "Left comparison base",
  "toolbar.rightBaseAria": "Right comparison base",
  "history.backAria": "Back in comparison history",
  "history.forwardAria": "Forward in comparison history",
  "history.entriesAria": "Comparison history entries",
  "history.entryAria": "History entry",
  "history.current": "Current",
  "workspace.brand": "Bible Research Workspace",
} as const;

function placeholders(value: string): string[] {
  return Array.from(value.matchAll(/\{([A-Za-z][A-Za-z0-9]*)\}/g), (match) =>
    match[1] ?? "").sort();
}

function duplicateKeys(raw: string): string[] {
  const seen = new Set<string>();
  const duplicates = new Set<string>();
  for (const match of raw.matchAll(/^\s*"([^"]+)":/gm)) {
    const key = match[1];
    if (!key) continue;
    if (seen.has(key)) duplicates.add(key);
    seen.add(key);
  }
  return Array.from(duplicates);
}

describe("interface language foundation", () => {
  it("defaults to zh-CN and switches in memory", () => {
    render(
      <InterfaceLanguageProvider>
        <LanguageProbe />
      </InterfaceLanguageProvider>,
    );
    expect(screen.getByText("zh-CN")).toBeInTheDocument();
    expect(screen.getByText("设置")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "English" }));
    expect(screen.getByText("en")).toBeInTheDocument();
    expect(screen.getByText("Settings")).toBeInTheDocument();
    expect(window.localStorage.getItem(INTERFACE_LANGUAGE_STORAGE_KEY)).toBe("en");

    fireEvent.click(screen.getByRole("button", { name: "中文" }));
    expect(screen.getByText("zh-CN")).toBeInTheDocument();
    expect(screen.getByText("设置")).toBeInTheDocument();
  });

  it("falls back to zh-CN for invalid or unavailable storage", () => {
    window.localStorage.setItem(INTERFACE_LANGUAGE_STORAGE_KEY, "invalid");
    const { unmount } = render(
      <InterfaceLanguageProvider>
        <LanguageProbe />
      </InterfaceLanguageProvider>,
    );
    expect(screen.getByText("zh-CN")).toBeInTheDocument();
    unmount();

    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    render(
      <InterfaceLanguageProvider>
        <LanguageProbe />
      </InterfaceLanguageProvider>,
    );
    expect(screen.getByText("zh-CN")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "English" }));
    expect(screen.getByText("en")).toBeInTheDocument();
    expect(screen.getByText("Settings")).toBeInTheDocument();
  });

  it("restores a valid saved language on remount", () => {
    window.localStorage.setItem(INTERFACE_LANGUAGE_STORAGE_KEY, "en");
    const first = render(
      <InterfaceLanguageProvider>
        <LanguageProbe />
      </InterfaceLanguageProvider>,
    );
    expect(screen.getByText("en")).toBeInTheDocument();
    first.unmount();

    render(
      <InterfaceLanguageProvider>
        <LanguageProbe />
      </InterfaceLanguageProvider>,
    );
    expect(screen.getByText("en")).toBeInTheDocument();
    expect(screen.getByText("Settings")).toBeInTheDocument();
  });

  it("has identical translation keys in both languages", () => {
    const zhKeys = Object.keys(translations["zh-CN"]).sort();
    const enKeys = Object.keys(translations.en).sort();
    expect(enKeys).toEqual(zhKeys);

    for (const language of ["zh-CN", "en"] as const satisfies readonly InterfaceLanguage[]) {
      for (const key of zhKeys as TranslationKey[]) {
        expect(translations[language][key]).not.toBe("");
      }
    }
  });
});

describe("JSON translation resources", () => {
  const ajv = new Ajv2020({ allErrors: true, strict: false });
  const validate = ajv.compile(translationSchema);

  it("validates zh-CN against the translation schema", () => {
    expect(validate(zhCN), ajv.errorsText(validate.errors)).toBe(true);
  });

  it("validates en against the translation schema", () => {
    expect(validate(en), ajv.errorsText(validate.errors)).toBe(true);
  });

  it("has exactly the same key sets", () => {
    expect(Object.keys(zhCN).sort()).toEqual(Object.keys(en).sort());
  });

  it("has no missing or extra keys relative to the baseline", () => {
    const baselineZhKeys = Object.keys(BASELINE_ZH_CN).sort();
    const baselineEnKeys = Object.keys(BASELINE_EN).sort();
    const migratedZhKeys = Object.keys(zhCN).filter((key) =>
      Object.prototype.hasOwnProperty.call(BASELINE_ZH_CN, key)).sort();
    const migratedEnKeys = Object.keys(en).filter((key) =>
      Object.prototype.hasOwnProperty.call(BASELINE_EN, key)).sort();
    expect(migratedZhKeys).toEqual(baselineZhKeys);
    expect(migratedEnKeys).toEqual(baselineEnKeys);
  });

  it("has no empty or whitespace-only values", () => {
    for (const resource of [zhCN, en]) {
      for (const value of Object.values(resource)) {
        expect(value.trim().length).toBeGreaterThan(0);
      }
    }
  });

  it("preserves placeholder sets across languages", () => {
    for (const key of Object.keys(zhCN) as TranslationKey[]) {
      expect(placeholders(translations.en[key])).toEqual(
        placeholders(translations["zh-CN"][key]),
      );
    }
  });

  it("contains no duplicate JSON keys", () => {
    expect(duplicateKeys(zhCNRaw)).toEqual([]);
    expect(duplicateKeys(enRaw)).toEqual([]);
  });

  it("matches the independent migration baseline exactly", () => {
    const migratedZh = Object.fromEntries(
      Object.keys(BASELINE_ZH_CN).map((key) =>
        [key, zhCN[key as keyof typeof zhCN]]),
    );
    const migratedEn = Object.fromEntries(
      Object.keys(BASELINE_EN).map((key) =>
        [key, en[key as keyof typeof en]]),
    );
    expect(migratedZh).toEqual(BASELINE_ZH_CN);
    expect(migratedEn).toEqual(BASELINE_EN);
  });

  it("exposes only the declared translation key type", () => {
    const validKey: TranslationKey = "settings.title";
    expect(validKey).toBe("settings.title");

    // @ts-expect-error TranslationKey is a closed union of current JSON keys.
    const invalidKey: TranslationKey = "missing.translation";
    expect(invalidKey).toBe("missing.translation");
  });

  it("interpolates dynamic selected-verse counts in both languages", () => {
    function CountProbe() {
      const { language, setLanguage, t } = useInterfaceLanguage();
      return (
        <div>
          <span>{language}</span>
          <span>{t("reading.selectedCount", { count: 3 })}</span>
          <button type="button" onClick={() => setLanguage("en")}>English</button>
        </div>
      );
    }

    render(
      <InterfaceLanguageProvider>
        <CountProbe />
      </InterfaceLanguageProvider>,
    );
    expect(screen.getByText("已选 3 节")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "English" }));
    expect(screen.getByText("3 verses selected")).toBeInTheDocument();
  });

  it("never shows a raw key or blank text for an unavailable runtime value", () => {
    function MissingProbe() {
      const { t } = useInterfaceLanguage();
      return (
        <span>
          {t("missing.translation" as unknown as TranslationKey)}
        </span>
      );
    }

    render(
      <InterfaceLanguageProvider>
        <MissingProbe />
      </InterfaceLanguageProvider>,
    );
    expect(screen.queryByText("missing.translation")).not.toBeInTheDocument();
  });
});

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

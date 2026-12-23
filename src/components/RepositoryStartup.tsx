import { useState } from "react";
import { useInterfaceLanguage } from "../i18n/InterfaceLanguageProvider.js";

export interface RepositoryStartupRequest {
  readonly kind: "library" | "legacy";
  readonly databaseFileName: string;
  readonly manifestFileName: string;
}

export function RepositoryStartup({
  checking,
  loading,
  error,
  previousDirectoryAvailable,
  onOpen,
  onReopenPrevious,
  onForgetPrevious,
  onRetry,
}: {
  readonly checking: boolean;
  readonly loading: boolean;
  readonly error: string | null;
  readonly previousDirectoryAvailable: boolean;
  readonly onOpen: (request: RepositoryStartupRequest) => void;
  readonly onReopenPrevious: () => void;
  readonly onForgetPrevious: () => void;
  readonly onRetry?: () => void;
}) {
  const { t } = useInterfaceLanguage();
  const [databaseFileName, setDatabaseFileName] = useState("CUVS.db");
  const [manifestFileName, setManifestFileName] = useState(
    "CUVS.manifest.json",
  );
  const [kind, setKind] = useState<"legacy" | "library">("library");
  const request = { kind, databaseFileName: databaseFileName.trim(), manifestFileName: manifestFileName.trim() };

  return (
    <main>
      <header>
        <div>
          <small>{t("workspace.brand")}</small>
          <h1>经文双栏比较</h1>
        </div>
      </header>
      <section className="startup" aria-labelledby="startup-heading">
        <h2 id="startup-heading">
          {previousDirectoryAvailable
            ? "Previous Bible data"
            : "Open a local Bible data directory"}
        </h2>
        <p>
          Select an authorized Bible library root containing bibles.sqlite and
          sources, or open a legacy single-Work package.
        </p>
        <label>Directory type
          <select value={kind} onChange={(event) => setKind(event.target.value as "library" | "legacy")}>
            <option value="library">Multi-Work Bible library</option>
            <option value="legacy">Legacy Bible package</option>
          </select>
        </label>
        {kind === "legacy" && <><label>
          Database filename
          <input
            value={databaseFileName}
            onChange={(event) => setDatabaseFileName(event.target.value)}
          />
        </label>
        <label>
          Manifest filename
          <input
            value={manifestFileName}
            onChange={(event) => setManifestFileName(event.target.value)}
          />
        </label></>}
        {checking && <p role="status">Checking previous Bible data…</p>}
        {!checking && previousDirectoryAvailable && (
          <>
            <button
              type="button"
              disabled={loading}
              onClick={onReopenPrevious}
            >
              {loading ? "Opening…" : "Reopen previous directory"}
            </button>
            <button
              type="button"
              disabled={
                loading ||
                (kind === "legacy" && (databaseFileName.trim() === "" ||
                manifestFileName.trim() === ""))
              }
              onClick={() => onOpen(request)}
            >
              Choose another directory
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={onForgetPrevious}
            >
              Forget previous directory
            </button>
          </>
        )}
        {!checking && !previousDirectoryAvailable && (
          <button
            type="button"
            disabled={
              loading ||
              (kind === "legacy" && (databaseFileName.trim() === "" ||
              manifestFileName.trim() === ""))
            }
            onClick={() => onOpen(request)}
          >
            {loading ? "Opening…" : "Choose data directory"}
          </button>
        )}
        {error && <p role="alert">{error}</p>}
        {error && onRetry && (
          <button type="button" disabled={loading} onClick={onRetry}>
            {loading ? "Retrying…" : "Retry bundled Bible library"}
          </button>
        )}
      </section>
    </main>
  );
}

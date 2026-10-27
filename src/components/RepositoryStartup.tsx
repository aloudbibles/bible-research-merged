import { useState } from "react";

export interface RepositoryStartupRequest {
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
}: {
  readonly checking: boolean;
  readonly loading: boolean;
  readonly error: string | null;
  readonly previousDirectoryAvailable: boolean;
  readonly onOpen: (request: RepositoryStartupRequest) => void;
  readonly onReopenPrevious: () => void;
  readonly onForgetPrevious: () => void;
}) {
  const [databaseFileName, setDatabaseFileName] = useState("CUVS.db");
  const [manifestFileName, setManifestFileName] = useState(
    "CUVS.manifest.json",
  );

  return (
    <main>
      <header>
        <div>
          <small>RESEARCH WORKSPACE</small>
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
          Select the directory containing the SQLite database, content files,
          and content identity manifest.
        </p>
        <label>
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
        </label>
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
                databaseFileName.trim() === "" ||
                manifestFileName.trim() === ""
              }
              onClick={() =>
                onOpen({
                  databaseFileName: databaseFileName.trim(),
                  manifestFileName: manifestFileName.trim(),
                })
              }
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
              databaseFileName.trim() === "" ||
              manifestFileName.trim() === ""
            }
            onClick={() =>
              onOpen({
                databaseFileName: databaseFileName.trim(),
                manifestFileName: manifestFileName.trim(),
              })
            }
          >
            {loading ? "Opening…" : "Choose data directory"}
          </button>
        )}
        {error && <p role="alert">{error}</p>}
      </section>
    </main>
  );
}

import { StrictMode, useEffect, useMemo, useRef, useState } from "react";
import type { ComponentType } from "react";
import ReactDOM from "react-dom/client";
import App from "./App.js";
import { RepositoryStartup } from "./components/RepositoryStartup.js";
import type { RepositoryStartupRequest } from "./components/RepositoryStartup.js";
import {
  pickBrowserDataDirectory,
} from "./platform/browser/BrowserDirectoryRawByteFileReader.js";
import {
  createBrowserBibleRepositoryRuntime,
  type BrowserBibleRepositoryRuntime,
} from "./platform/browser/createBrowserBibleRepositoryRuntime.js";
import {
  IndexedDbBibleDirectoryStore,
  type BibleDirectoryStore,
  type RememberedBibleDirectory,
} from "./platform/browser/RememberedBibleDirectoryStore.js";
import {
  openAndRememberBibleDirectory,
  reopenRememberedBibleDirectory,
  restoreRememberedBibleDirectory,
} from "./platform/browser/rememberedBibleDirectory.js";
import { IndexedDbHistoryPersistence } from "./platform/browser/IndexedDbHistoryPersistence.js";
import type { HistoryPersistencePort } from "./application/comparison-history/historyPersistence.js";
import { ResearchService } from "./application/research/ResearchService.js";
import { ResearchHistoryReadService } from "./application/research/ResearchHistoryReadService.js";
import { IndexedDbResearchPersistence } from "./platform/browser/IndexedDbResearchPersistence.js";
import { IndexedDbEvaluationAssessmentPersistence } from "./platform/browser/IndexedDbEvaluationAssessmentPersistence.js";
import { IndexedDbEvidencePersistence } from "./platform/browser/IndexedDbEvidencePersistence.js";
import { EvidenceWorkbenchService } from "./application/evidence/EvidenceWorkbenchService.js";
import { ResearchWorkbench } from "./components/ResearchWorkbench.js";
import { EvidenceWorkbench } from "./components/EvidenceWorkbench.js";
import type { FingerprintOverlayPreview } from "./components/fingerprintOverlayModel.js";
import { createBrowserPassageFingerprintRuntime } from "./platform/browser/createBrowserPassageFingerprintRuntime.js";
import { createUnavailableBibleLibraryManagement } from "./application/bible-library/bibleLibraryManagement.js";
import { createBrowserReviewedThemeChainRuntime } from "./platform/browser/createBrowserReviewedThemeChainRuntime.js";
import "./styles.css";

const fingerprintRuntime = createBrowserPassageFingerprintRuntime();
const reviewedThemeChainRuntime = createBrowserReviewedThemeChainRuntime();

function BrowserApplication() {
  const [overlayPreview, setOverlayPreview] = useState<FingerprintOverlayPreview>();
  const [overlayError, setOverlayError] = useState<string | null>(null);
  const [ResearchSnapshotExportControl, setResearchSnapshotExportControl] =
    useState<ComponentType | null>(null);
  const [P3FirstDatasetApplyControl, setP3FirstDatasetApplyControl] =
    useState<ComponentType | null>(null);
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    let disposed = false;
    void import("./dev/ResearchSnapshotExportControl.js").then((module) => {
      if (!disposed) setResearchSnapshotExportControl(() => module.ResearchSnapshotExportControl);
    }).catch((error: unknown) => {
      if (!disposed) setOverlayError(`Research snapshot exporter failed to load: ${errorMessage(error)}`);
    });
    return () => { disposed = true; };
  }, []);
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    let disposed = false;
    void import("./dev/P3FirstDatasetApplyControl.js").then((module) => {
      if (!disposed) setP3FirstDatasetApplyControl(() => module.P3FirstDatasetApplyControl);
    }).catch((error: unknown) => {
      if (!disposed) setOverlayError(`P3 Apply control failed to load: ${errorMessage(error)}`);
    });
    return () => { disposed = true; };
  }, []);
  useEffect(() => {
    if (import.meta.env.DEV &&
        new URLSearchParams(window.location.search).get("fingerprintOverlay") === "ab") {
      let disposed = false;
      void import("./dev/abFingerprintOverlayPreview.js").then((preview) => {
        const projected = preview.loadAbFingerprintOverlayPreview(true, window.location.search);
        if (!disposed) setOverlayPreview(projected);
      }).catch((error: unknown) => {
        if (!disposed) setOverlayError(`Fingerprint preview failed: ${errorMessage(error)}`);
      });
      return () => { disposed = true; };
    }
  }, []);
  const [runtime, setRuntime] = useState<BrowserBibleRepositoryRuntime | null>(
    null,
  );
  const bibleLibraryManagement = useMemo(
    () => runtime ? createUnavailableBibleLibraryManagement(runtime.repository) : null,
    [runtime],
  );
  const [opening, setOpening] = useState(false);
  const [checking, setChecking] = useState(true);
  const [openError, setOpenError] = useState<string | null>(null);
  const [previousDirectory, setPreviousDirectory] =
    useState<RememberedBibleDirectory | null>(null);
  const [canForgetDirectory, setCanForgetDirectory] = useState(false);
  const storeRef = useRef<BibleDirectoryStore | null>(null);
  const historyPersistenceRef = useRef<HistoryPersistencePort | null>(null);
  const researchServiceRef = useRef<ResearchService | null>(null);
  const historyReadRef = useRef<ResearchHistoryReadService | null>(null);
  const evidenceServiceRef = useRef<EvidenceWorkbenchService | null>(null);
  const restoreStartedRef = useRef(false);
  if (!storeRef.current) {
    storeRef.current = new IndexedDbBibleDirectoryStore();
  }
  const store = storeRef.current;
  if (!historyPersistenceRef.current) {
    historyPersistenceRef.current = new IndexedDbHistoryPersistence();
  }
  const historyPersistence = historyPersistenceRef.current;
  if (!researchServiceRef.current) {
    researchServiceRef.current = new ResearchService(
      new IndexedDbResearchPersistence(),
      () => crypto.randomUUID(),
    );
  }
  const researchService = researchServiceRef.current;
  if (!historyReadRef.current) {
    historyReadRef.current = new ResearchHistoryReadService(
      new IndexedDbEvaluationAssessmentPersistence(),
    );
  }
  const historyRead = historyReadRef.current;
  if (!evidenceServiceRef.current) {
    evidenceServiceRef.current = new EvidenceWorkbenchService(
      researchService,
      new IndexedDbEvidencePersistence(),
    );
  }
  const evidenceService = evidenceServiceRef.current;
  const snapshotExportControl = ResearchSnapshotExportControl
    ? <ResearchSnapshotExportControl />
    : null;
  const p3FirstDatasetApplyControl = P3FirstDatasetApplyControl
    ? <P3FirstDatasetApplyControl />
    : null;

  useEffect(() => {
    void researchService.hydrate();
  }, [researchService]);

  const createVerifiedRuntime = async (
    directory: RememberedBibleDirectory,
  ): Promise<BrowserBibleRepositoryRuntime> => {
    const nextRuntime = createBrowserBibleRepositoryRuntime(directory.kind === "library"
      ? { directoryHandle: directory.handle, kind: "library" }
      : {
          directoryHandle: directory.handle,
          databaseFileName: directory.databaseFileName,
          manifestFileName: directory.manifestFileName,
        });
    try {
      await nextRuntime.verify();
      return nextRuntime;
    } catch (error) {
      try {
        await nextRuntime.dispose();
      } catch (disposeError) {
        throw new Error(
          `${errorMessage(error)} The failed Repository could not be disposed: ${errorMessage(disposeError)}`,
        );
      }
      throw error;
    }
  };

  const activateRuntime = (nextRuntime: BrowserBibleRepositoryRuntime, directory: RememberedBibleDirectory | null) => {
    disposeActiveRuntime();
    activeRuntime = nextRuntime;
    setRuntime(nextRuntime);
    setPreviousDirectory(directory);
  };

  useEffect(() => {
    if (restoreStartedRef.current) {
      return;
    }
    restoreStartedRef.current = true;
    if (import.meta.env.DEV) {
      void import("./platform/browser/openDevelopmentBibleLibrary.js")
        .then(({ openDevelopmentBibleLibrary }) => openDevelopmentBibleLibrary())
        .then((devRuntime) => activateRuntime(devRuntime, null))
        .catch((error: unknown) => setOpenError(
          `Could not open the development Bible library at local-input/bible: ${errorMessage(error)}`,
        ))
        .finally(() => setChecking(false));
      return;
    }
    void restoreRememberedBibleDirectory(store, async (directory) => {
      const restoredRuntime = await createVerifiedRuntime(directory);
      activateRuntime(restoredRuntime, directory);
    }).then((result) => {
      if (result.kind !== "opened") {
        setPreviousDirectory(
          result.kind === "permission-required" ||
            result.kind === "recovery"
            ? result.directory
            : null,
        );
      }
      setCanForgetDirectory(result.kind === "recovery");
      if (result.kind === "recovery") {
        setOpenError(
          `Could not reopen the previous Bible data directory: ${result.error}`,
        );
      }
      setChecking(false);
    });
  }, [store]);

  const openNewDirectory = async ({
    kind, databaseFileName, manifestFileName,
  }: RepositoryStartupRequest) => {
    setOpening(true);
    setOpenError(null);
    let nextRuntime: BrowserBibleRepositoryRuntime | null = null;
    try {
      const handle = await pickBrowserDataDirectory();
      const directory = {
        handle,
        kind,
        databaseFileName,
        manifestFileName,
      };
      nextRuntime = await openAndRememberBibleDirectory(
        store,
        directory,
        () => createVerifiedRuntime(directory),
      );
      activateRuntime(nextRuntime, directory);
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) {
        setOpenError(errorMessage(error));
      }
    } finally {
      setOpening(false);
    }
  };

  const reopenPreviousDirectory = async () => {
    if (!previousDirectory) {
      setOpenError("No previous Bible data directory is available.");
      return;
    }
    setOpening(true);
    setOpenError(null);
    try {
      await reopenRememberedBibleDirectory(previousDirectory, async (directory) => {
        const restoredRuntime = await createVerifiedRuntime(directory);
        activateRuntime(restoredRuntime, directory);
      });
    } catch (error) {
      setOpenError(
        `Could not reopen the previous Bible data directory: ${errorMessage(error)}`,
      );
    } finally {
      setOpening(false);
    }
  };

  const forgetPreviousDirectory = async () => {
    try {
      await store.clear();
      setPreviousDirectory(null);
      setCanForgetDirectory(false);
      setOpenError(null);
    } catch (error) {
      setOpenError(
        `Could not forget the previous Bible data directory: ${errorMessage(error)}`,
      );
    }
  };

  if (runtime) {
    return (
      <>
      {overlayError && <p role="alert">{overlayError}</p>}
      {snapshotExportControl}
      {p3FirstDatasetApplyControl}
      <button type="button" onClick={() => {
        disposeActiveRuntime();
        setRuntime(null);
      }}>Close Bible directory</button>
      <App
        repository={runtime.repository}
        historyPersistence={historyPersistence}
        researchService={researchService}
        historyRead={historyRead}
        evidenceCapability={evidenceService}
        fingerprintOverlayPreview={overlayPreview}
        fingerprintCapability={fingerprintRuntime.capability}
        bibleLibraryManagement={bibleLibraryManagement ?? undefined}
        themeChainReader={reviewedThemeChainRuntime.reader}
      />
      </>
    );
  }

  return (
    <>
      {overlayError && <p role="alert">{overlayError}</p>}
      <RepositoryStartup
        checking={checking}
        loading={opening}
        error={openError}
        previousDirectoryAvailable={
          previousDirectory !== null || canForgetDirectory
        }
        onOpen={openNewDirectory}
        onReopenPrevious={reopenPreviousDirectory}
        onForgetPrevious={forgetPreviousDirectory}
      />
      <aside>
        {snapshotExportControl}
        {p3FirstDatasetApplyControl}
        <ResearchWorkbench
          researchService={researchService}
          historyRead={historyRead}
          leftPosition={{ workCode: null, bookNumber: 1, chapterNumber: 1 }}
          rightPosition={{ workCode: null, bookNumber: 1, chapterNumber: 1 }}
        />
        <EvidenceWorkbench
          researchService={researchService}
          evidenceCapability={evidenceService}
        />
      </aside>
    </>
  );
}

let activeRuntime: BrowserBibleRepositoryRuntime | null = null;
function disposeActiveRuntime() {
  const runtime = activeRuntime;
  activeRuntime = null;
  if (runtime) {
    void runtime.dispose().catch((error: unknown) => {
      console.error("Could not dispose the browser Bible Repository.", error);
    });
  }
}

window.addEventListener("pagehide", disposeActiveRuntime);
function disposeFingerprintRuntime() {
  void fingerprintRuntime.dispose().catch((error: unknown) => {
    console.error("Could not dispose the browser Fingerprint capability.", error);
  });
}
window.addEventListener("pagehide", disposeFingerprintRuntime);
function disposeReviewedThemeChainRuntime() {
  void reviewedThemeChainRuntime.dispose().catch((error: unknown) => {
    console.error("Could not dispose the browser Reviewed Theme Chain capability.", error);
  });
}
window.addEventListener("pagehide", disposeReviewedThemeChainRuntime);

const root = ReactDOM.createRoot(document.getElementById("root")!);
root.render(
  <StrictMode>
    <BrowserApplication />
  </StrictMode>,
);

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    root.unmount();
    window.removeEventListener("pagehide", disposeActiveRuntime);
    disposeActiveRuntime();
    window.removeEventListener("pagehide", disposeFingerprintRuntime);
    disposeFingerprintRuntime();
  });
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

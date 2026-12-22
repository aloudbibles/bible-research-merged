import { StrictMode, useEffect, useMemo, useRef, useState } from "react";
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
import type { FingerprintOverlayPreview } from "./components/fingerprintOverlayModel.js";
import { createBrowserPassageFingerprintRuntime } from "./platform/browser/createBrowserPassageFingerprintRuntime.js";
import { createBrowserCuvsUiFingerprintRuntime } from "./platform/browser/createBrowserCuvsUiFingerprintRuntime.js";
import { createUnavailableBibleLibraryManagement } from "./application/bible-library/bibleLibraryManagement.js";
import { createBrowserReviewedThemeChainRuntime } from "./platform/browser/createBrowserReviewedThemeChainRuntime.js";
import { createBrowserRuthL2L3PilotRuntime } from "./platform/browser/createBrowserRuthL2L3Pilot.js";
import { createProductionApprovedAnalysisRuntime } from "./platform/browser/createProductionApprovedAnalysisRuntime.js";
import { LocalStorageCustomCandidateRouteStore } from "./platform/browser/LocalStorageCustomCandidateRouteStore.js";
import type { CustomCandidateRouteStore } from "./application/custom-candidate-routes/CustomCandidateRouteStore.js";
import { BrowserScriptureClipboard } from "./platform/browser/BrowserScriptureClipboard.js";
import { createBrowserScriptureSearchCapability } from "./platform/browser/BrowserScriptureSearchCapability.js";
import { openBundledBibleLibrary } from "./platform/browser/openBundledBibleLibrary.js";
import { createFormulaScripturePreviewCapability } from "./application/formulaThemeChain/FormulaScripturePreviewCapability.js";
import { createBrowserFormulaIndexRuntime } from "./platform/browser/createBrowserFormulaIndexRuntime.js";
import { formulaThemeChainAsset } from "./platform/browser/formulaThemeChainAssets.js";
import { createBrowserFormulaImportCapability } from "./platform/browser/createBrowserFormulaImportCapability.js";
import { isSharedThemeChainPresentationPreviewEnabled } from "./dev/sharedThemeChainPresentationPreviewOptIn.js";
import { InterfaceLanguageProvider } from "./i18n/InterfaceLanguageProvider.js";
import {
  LocalStorageScriptureSearchHistoryStore,
  MemoryScriptureSearchHistoryStore,
} from "./platform/browser/LocalStorageScriptureSearchHistoryStore.js";
import "./styles.css";

const cuvsUiCandidateEnabled =
  import.meta.env.DEV
    ? new URLSearchParams(window.location.search).get("fingerprintCandidate") === "cuvs-ui-v1"
    : import.meta.env.BRM_B5_COMBINED === "1" ||
      (import.meta.env.BRM_B5_CUVS_UI_CANDIDATE === "1" &&
       new URLSearchParams(window.location.search).get("fingerprintCandidate") === "cuvs-ui-v1");
const fingerprintRuntime = cuvsUiCandidateEnabled
  ? createBrowserCuvsUiFingerprintRuntime({
    candidateUrl: import.meta.env.DEV
      ? "/__brm_cuvs_ui_candidate/BRM_CUVS_FINGERPRINT_UI_V1.sqlite"
      : "/fingerprint-candidates/cuvs-ui-v1/BRM_CUVS_FINGERPRINT_UI_V1.sqlite",
    byteLength: 17506304,
    sha256: "29698e86d86fc23ea3da722c235d4b8ea92b0a9e1b8739db87420411f28b9d15",
    applicationId: 1112692041,
    userVersion: 1,
    contract: "BRM_CUVS_FINGERPRINT_UI_V1",
    counts: Object.freeze({
      ui_passage: 1189,
      ui_witness: 1189,
      ui_vocabulary: 1,
      ui_artifact: 1189,
      ui_revision: 1189,
      ui_step: 5588,
      ui_resolution: 27940,
      ui_resolution_alternative: 0,
      ui_proposal: 0,
      ui_review_decision: 0,
    }),
  })
  : createBrowserPassageFingerprintRuntime();
const sharedThemeChainPresentationPreviewEnabled =
  import.meta.env.DEV
    ? isSharedThemeChainPresentationPreviewEnabled(true, window.location.search)
    : false;
const reviewedThemeChainRuntime = createBrowserReviewedThemeChainRuntime();
const formulaIndexRuntime = createBrowserFormulaIndexRuntime(
  formulaThemeChainAsset,
  reviewedThemeChainRuntime.reader,
);
const formulaImportCapability = createBrowserFormulaImportCapability();
void formulaIndexRuntime.capability.listFormulas({
  query: "",
  publicationStatus: "all",
  completeness: "all",
}).catch(() => undefined);
const ruthL2L3PilotRuntime = createBrowserRuthL2L3PilotRuntime();
const approvedAnalysisRuntime = createProductionApprovedAnalysisRuntime();
void approvedAnalysisRuntime.load();
let customCandidateRouteStore: CustomCandidateRouteStore | undefined;
try {
  customCandidateRouteStore =
    new LocalStorageCustomCandidateRouteStore(window.localStorage);
} catch {
  customCandidateRouteStore = undefined;
}

function BrowserApplication() {
  const [overlayPreview, setOverlayPreview] = useState<FingerprintOverlayPreview>();
  const [overlayError, setOverlayError] = useState<string | null>(null);
  const [reviewedThemeChainV3Runtime, setReviewedThemeChainV3Runtime] = useState<
    | {
        readonly listProfiles: () => readonly (
          | "MARK_2KINGS_LEGACY_V2"
          | "LUKE_1SAMUEL_V2"
        )[];
        readonly load: (profileId:
          | "MARK_2KINGS_LEGACY_V2"
          | "LUKE_1SAMUEL_V2") => Promise<import("./core/reviewedThemeChainV3/index.js").ReviewedThemeChainV3Snapshot>;
        dispose(): Promise<void>;
      }
    | undefined
  >(undefined);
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
  useEffect(() => {
    if (!import.meta.env.DEV || !sharedThemeChainPresentationPreviewEnabled) return;
    let active = true;
    let runtime:
      | {
          readonly listProfiles: () => readonly (
            | "MARK_2KINGS_LEGACY_V2"
            | "LUKE_1SAMUEL_V2"
          )[];
          readonly load: (profileId:
            | "MARK_2KINGS_LEGACY_V2"
            | "LUKE_1SAMUEL_V2") => Promise<import("./core/reviewedThemeChainV3/index.js").ReviewedThemeChainV3Snapshot>;
          dispose(): Promise<void>;
        }
      | undefined;
    void import("./platform/browser/createBrowserReviewedThemeChainV3Runtime.js")
      .then(({ createBrowserReviewedThemeChainV3Runtime }) => {
        runtime = createBrowserReviewedThemeChainV3Runtime();
        if (active) setReviewedThemeChainV3Runtime(runtime);
      })
      .catch((error: unknown) => {
        console.error("Could not initialize the development-only unified v3 Theme Chain preview.", error);
      });
    return () => {
      active = false;
      if (runtime) void runtime.dispose();
    };
  }, []);
  const [runtime, setRuntime] = useState<BrowserBibleRepositoryRuntime | null>(
    null,
  );
  const searchHistoryStoreRef =
    useRef<
      LocalStorageScriptureSearchHistoryStore |
      MemoryScriptureSearchHistoryStore |
      null
    >(null);
  if (!searchHistoryStoreRef.current) {
    try {
      searchHistoryStoreRef.current =
        new LocalStorageScriptureSearchHistoryStore(window.localStorage);
    } catch {
      searchHistoryStoreRef.current = new MemoryScriptureSearchHistoryStore();
    }
  }
  const bibleLibraryManagement = useMemo(
    () => runtime ? createUnavailableBibleLibraryManagement(runtime.repository) : null,
    [runtime],
  );
  const formulaPreviewCapability = useMemo(
    () => runtime ? createFormulaScripturePreviewCapability(runtime.repository) : undefined,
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
  const restoreStartedRef = useRef(false);
  const bundledStartupControllerRef = useRef<AbortController | null>(null);
  if (!storeRef.current) {
    storeRef.current = new IndexedDbBibleDirectoryStore();
  }
  const store = storeRef.current;
  if (!historyPersistenceRef.current) {
    historyPersistenceRef.current = new IndexedDbHistoryPersistence();
  }
  const historyPersistence = historyPersistenceRef.current;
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
    if (import.meta.env.BRM_B5_BUNDLED_BIBLE === "1") {
      const controller = new AbortController();
      bundledStartupControllerRef.current = controller;
      void openBundledBibleLibrary(controller.signal)
        .then((bundledRuntime) => activateRuntime(bundledRuntime, null))
        .catch((error: unknown) => {
          if (!(error instanceof DOMException && error.name === "AbortError")) {
            setOpenError(`Could not open the bundled Bible library: ${errorMessage(error)}`);
          }
        })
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

  const retryBundledLibrary = async () => {
    if (import.meta.env.BRM_B5_BUNDLED_BIBLE !== "1") return;
    bundledStartupControllerRef.current?.abort();
    const controller = new AbortController();
    bundledStartupControllerRef.current = controller;
    setOpening(true);
    setOpenError(null);
    try {
      const bundledRuntime = await openBundledBibleLibrary(controller.signal);
      activateRuntime(bundledRuntime, null);
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) {
        setOpenError(`Could not open the bundled Bible library: ${errorMessage(error)}`);
      }
    } finally {
      setOpening(false);
    }
  };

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
      <App
        repository={runtime.repository}
        scriptureSearchCapability={createBrowserScriptureSearchCapability(runtime)}
        scriptureSearchHistoryStore={searchHistoryStoreRef.current}
        historyPersistence={historyPersistence}
        scriptureClipboard={new BrowserScriptureClipboard()}
        customCandidateRouteStore={customCandidateRouteStore}
        fingerprintOverlayPreview={overlayPreview}
        fingerprintCapability={fingerprintRuntime.capability}
        bibleLibraryManagement={bibleLibraryManagement ?? undefined}
        themeChainReader={reviewedThemeChainRuntime.reader}
        themeChainV3Runtime={reviewedThemeChainV3Runtime}
        sharedThemeChainPresentationPreviewEnabled={sharedThemeChainPresentationPreviewEnabled}
        l2l3Pilot={ruthL2L3PilotRuntime.capability}
        l2l3StepAnalysis={ruthL2L3PilotRuntime.stepAnalysis}
        approvedAnalysisRegistry={approvedAnalysisRuntime.getRegistry()}
        formulaPreviewCapability={formulaPreviewCapability}
        formulaIndexCapability={formulaIndexRuntime.capability}
        formulaChapterPairCapability={formulaIndexRuntime.chapterPairCapability}
        formulaImportCapability={formulaImportCapability}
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
        onRetry={
          import.meta.env.BRM_B5_BUNDLED_BIBLE === "1"
            ? retryBundledLibrary
            : undefined
        }
      />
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
function disposeFormulaIndexRuntime() {
  void formulaIndexRuntime.dispose().catch((error: unknown) => {
    console.error("Could not dispose the browser Formula Index capability.", error);
  });
}
window.addEventListener("pagehide", disposeFormulaIndexRuntime);
function disposeFormulaImportCapability() {
  void formulaImportCapability.dispose().catch((error: unknown) => {
    console.error("Could not dispose the browser Formula import capability.", error);
  });
}
window.addEventListener("pagehide", disposeFormulaImportCapability);

const root = ReactDOM.createRoot(document.getElementById("root")!);
root.render(
  <StrictMode>
    <InterfaceLanguageProvider>
      <BrowserApplication />
    </InterfaceLanguageProvider>
  </StrictMode>,
);

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    root.unmount();
    window.removeEventListener("pagehide", disposeActiveRuntime);
    disposeActiveRuntime();
    window.removeEventListener("pagehide", disposeFingerprintRuntime);
    disposeFingerprintRuntime();
    window.removeEventListener("pagehide", disposeFormulaIndexRuntime);
    disposeFormulaIndexRuntime();
    window.removeEventListener("pagehide", disposeFormulaImportCapability);
    disposeFormulaImportCapability();
  });
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

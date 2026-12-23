import { useEffect, useRef, useState, type RefObject } from "react";
import type {
  BibleLibraryManagementCapability,
  BibleLibraryManagementState,
  BibleLibraryMutationCode,
} from "../application/bible-library/bibleLibraryManagement.js";
import { mutationMessages } from "../application/bible-library/bibleLibraryManagement.js";

export function BibleVersionManager({
  capability,
  leftWorkCode,
  rightWorkCode,
  onMutation,
  open: controlledOpen,
  onClose,
  showOpener = true,
  openerRef,
}: {
  readonly capability: BibleLibraryManagementCapability;
  readonly leftWorkCode: string | null;
  readonly rightWorkCode: string | null;
  readonly onMutation: (code: "INSTALLED" | "REMOVED", removedWorkCode?: string) => Promise<void>;
  readonly open?: boolean;
  readonly onClose?: () => void;
  readonly showOpener?: boolean;
  readonly openerRef?: RefObject<HTMLButtonElement | null>;
}) {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen ?? internalOpen;
  const [state, setState] = useState<BibleLibraryManagementState | null>(null);
  const [busy, setBusy] = useState(false);
  const [phase, setPhase] = useState("");
  const [feedback, setFeedback] = useState("");
  const [confirmation, setConfirmation] = useState<string | null>(null);
  const internalOpener = useRef<HTMLButtonElement>(null);
  const opener = openerRef ?? internalOpener;
  const dialog = useRef<HTMLDialogElement>(null);
  const operation = useRef(false);

  useEffect(() => {
    if (!open) return;
    let active = true;
    setState(null);
    setFeedback("");
    void capability.inspect().then(
      (next) => { if (active) setState(next); },
      () => { if (active) setState({ status: "error", works: [] }); },
    );
    return () => { active = false; };
  }, [open, capability]);

  useEffect(() => {
    if (open && dialog.current && !dialog.current.open) dialog.current.showModal();
  }, [open]);

  const close = () => {
    if (operation.current) return;
    dialog.current?.close();
    if (controlledOpen === undefined) setInternalOpen(false);
    else onClose?.();
    setConfirmation(null);
    opener.current?.focus({ preventScroll: true });
  };

  const load = async (verify: boolean) => {
    setState(null);
    setFeedback("");
    try {
      setState(await (verify ? capability.verify() : capability.refresh()));
    } catch {
      setState({ status: "error", works: [] });
    }
  };

  const run = async (action: "install" | "remove", workCode?: string) => {
    if (operation.current || !capability.mutationAvailable || !state ||
        state.status !== "healthy") return;
    if (action === "remove" && (!workCode || state.works.length < 2)) {
      setFeedback(mutationMessages.LAST_WORK_REMOVAL_NOT_ALLOWED);
      return;
    }
    operation.current = true;
    setBusy(true);
    setConfirmation(null);
    setFeedback("");
    try {
      let result: BibleLibraryMutationCode;
      if (action === "install") {
        const selected = await capability.selectLocalPackage();
        if (!selected) return;
        setPhase("Validating local package…");
        result = (await capability.installLocalPackage(selected, (next) => {
          setPhase(next === "validating" ? "Validating local package…" : "Installing local package…");
        })).code;
      } else {
        setPhase(`Removing ${workCode}…`);
        result = (await capability.removeWork(workCode!)).code;
      }
      if (result === "INSTALLED" || result === "REMOVED" || result === "SOURCE_CLEANUP_PENDING") {
        setPhase("Refreshing Bible library…");
        try {
          await onMutation(result === "INSTALLED" ? "INSTALLED" : "REMOVED",
            action === "remove" ? workCode : undefined);
          setState(await capability.refresh());
        } catch {
          result = "LIBRARY_REFRESH_FAILED_AFTER_MUTATION";
        }
      }
      setFeedback(mutationMessages[result]);
    } catch {
      setState((current) => ({ status: "error", works: current?.works ?? [] }));
      setFeedback("Bible library operation failed. Reopen the Bible library and try again.");
    } finally {
      operation.current = false;
      setBusy(false);
      setPhase("");
    }
  };

  const selected = state?.works.find((work) => work.code === confirmation);
  const canMutate = capability.mutationAvailable && state?.status === "healthy" && !busy;

  return (
    <>
      {showOpener && (
        <button
          ref={internalOpener}
          type="button"
          onClick={() => setInternalOpen(true)}
        >
          Manage Bible Versions
        </button>
      )}
      {open && <dialog ref={dialog} className="bible-version-manager" onCancel={(event) => {
        event.preventDefault();
        close();
      }} aria-labelledby="bible-version-manager-title">
        <h2 id="bible-version-manager-title">Manage Bible Versions</h2>
        <p role="status">Library status: {state?.status ?? "loading"}</p>
        {state?.status === "locked" && <p>The Bible library is busy; retry after maintenance finishes.</p>}
        {state?.status === "reconciliation-required" &&
          <p>The Bible library needs maintenance outside this manager before changes can continue.</p>}
        {state?.reason && <p role="alert">{mutationMessages[state.reason]}</p>}
        {!capability.mutationAvailable && (
          <p>Local version management is not available in this runtime.</p>
        )}
        {state?.status === "error" && <p role="alert">Could not inspect the Bible library.</p>}
        <h3>Installed versions</h3>
        <ul>
          {state?.works.map((work) => (
            <li key={work.code}>
              <span>{work.name} ({work.code}) · {work.locale} · {work.bookCount.toLocaleString()} Books · {work.chapterCount.toLocaleString()} Chapters · {work.verseCount.toLocaleString()} Verses</span>
              <button type="button" disabled={!canMutate || state.works.length < 2}
                onClick={() => setConfirmation(work.code)}>Remove {work.code}</button>
            </li>
          ))}
        </ul>
        {selected && <div role="group" aria-label={`Confirm removal of ${selected.code}`}>
          <p>Remove {selected.name} ({selected.code})? Removing this Bible version removes its local Scripture source and metadata from the Bible library. History and Research records are not deleted.</p>
          <p>{leftWorkCode === selected.code && rightWorkCode === selected.code
            ? "Left and Right pane selections will be affected."
            : leftWorkCode === selected.code ? "Left pane selection will be affected."
              : rightWorkCode === selected.code ? "Right pane selection will be affected."
                : "Neither pane currently uses this version."}</p>
          <button type="button" disabled={!canMutate} onClick={() => void run("remove", selected.code)}>Confirm remove</button>
          <button type="button" onClick={() => setConfirmation(null)}>Cancel</button>
        </div>}
        <button type="button" disabled={!canMutate} onClick={() => void run("install")}>
          Install local package
        </button>
        <button type="button" disabled={busy} onClick={() => void load(false)}>Refresh installed versions</button>
        {capability.mutationAvailable && <button type="button" disabled={busy} onClick={() => void load(true)}>Verify library</button>}
        {busy && <p role="status">{phase || "Selecting local package…"}</p>}
        {feedback && <p role="status">{feedback}</p>}
        <button type="button" disabled={busy} onClick={close}>Close version manager</button>
      </dialog>}
    </>
  );
}

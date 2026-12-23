/** @vitest-environment jsdom */
import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { BibleVersionManager } from "../../src/components/BibleVersionManager.js";
import type {
  BibleLibraryManagementCapability, BibleLibraryManagementState,
  BibleLibraryMutationResult, LocalBiblePackage,
} from "../../src/application/bible-library/bibleLibraryManagement.js";
import { createUnavailableBibleLibraryManagement } from "../../src/application/bible-library/bibleLibraryManagement.js";
import type { BibleRepository } from "../../src/core/repository/BibleRepository.js";

const works = [
  { code: "CUVS", name: "Chinese Union", locale: "zh", bookCount: 66, chapterCount: 1189, verseCount: 31100 },
  { code: "KJV", name: "King James", locale: "en", bookCount: 66, chapterCount: 1189, verseCount: 31102 },
];

function capability(status: BibleLibraryManagementState["status"] = "healthy") {
  const state: BibleLibraryManagementState = { status, works };
  const result: BibleLibraryMutationResult = { code: "INSTALLED" };
  const inspect = vi.fn(async () => state);
  return {
    mutationAvailable: true,
    inspect,
    verify: vi.fn(async () => state),
    refresh: vi.fn(async () => state),
    selectLocalPackage: vi.fn(async () => ({ token: "opaque", label: "Local package" })),
    installLocalPackage: vi.fn(async (_input: LocalBiblePackage,
      _onProgress: (phase: "validating" | "installing") => void) => result),
    removeWork: vi.fn(async (): Promise<BibleLibraryMutationResult> => ({ code: "REMOVED" })),
    reopenRuntime: vi.fn(async () => { throw new Error("not used"); }),
  } satisfies BibleLibraryManagementCapability;
}

function mount(manager: BibleLibraryManagementCapability = capability(), leftWorkCode = "CUVS", rightWorkCode = "KJV",
  onMutation = vi.fn(async () => {})) {
  render(<BibleVersionManager capability={manager} leftWorkCode={leftWorkCode}
    rightWorkCode={rightWorkCode} onMutation={onMutation} />);
  const opener = screen.getByRole("button", { name: "Manage Bible Versions" });
  fireEvent.click(opener);
  return { manager, opener, onMutation };
}

beforeEach(() => {
  HTMLDialogElement.prototype.showModal = function () { this.setAttribute("open", ""); };
  HTMLDialogElement.prototype.close = function () { this.removeAttribute("open"); };
});
afterEach(cleanup);

describe("Bible Version Manager", () => {
  it("opens without mutation, lists real per-Work counts, and closes to its opener", async () => {
    const fetch = vi.spyOn(globalThis, "fetch");
    const { opener, manager } = mount();
    expect(await screen.findByText(/31,100 Verses/)).toBeInTheDocument();
    expect(screen.getByText(/31,102 Verses/)).toBeInTheDocument();
    expect(screen.getByText("Library status: healthy")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Close version manager" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(opener).toHaveFocus();
    expect(manager.installLocalPackage).not.toHaveBeenCalled();
    expect(manager.removeWork).not.toHaveBeenCalled();
    expect(fetch).not.toHaveBeenCalled();
    fetch.mockRestore();
  });

  it.each(["locked", "reconciliation-required", "error"] as const)(
    "shows %s without allowing mutation", async (status) => {
      mount(capability(status));
      expect(await screen.findByText(`Library status: ${status}`)).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Install local package" })).toBeDisabled();
      expect(screen.getByRole("button", { name: "Remove CUVS" })).toBeDisabled();
    },
  );

  it("shows installed Works but disables install and removal when transport is unavailable", async () => {
    const repository = { getWorks: vi.fn(async () => works) } as unknown as BibleRepository;
    const manager = createUnavailableBibleLibraryManagement(repository);
    mount(manager);
    expect(await screen.findByText(/31,102 Verses/)).toBeInTheDocument();
    expect(screen.getByText("Library status: transport-unavailable")).toBeInTheDocument();
    expect(screen.getByText("Local version management is not available in this runtime.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Install local package" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Remove KJV" })).toBeDisabled();
    expect(await manager.installLocalPackage({ token: "x", label: "x" }, () => {})).toEqual({ code: "TRANSPORT_UNAVAILABLE" });
  });

  it("runs one install, disables concurrent mutation, and refreshes only after success", async () => {
    let settle!: (result: BibleLibraryMutationResult) => void;
    const pending = new Promise<BibleLibraryMutationResult>((resolve) => { settle = resolve; });
    const manager = capability();
    manager.installLocalPackage.mockImplementationOnce((_input, onProgress) => {
      onProgress("installing");
      return pending;
    });
    const onMutation = vi.fn(async () => {});
    mount(manager, "CUVS", "KJV", onMutation);
    await screen.findByText("Library status: healthy");
    fireEvent.click(screen.getByRole("button", { name: "Install local package" }));
    await waitFor(() => expect(manager.installLocalPackage).toHaveBeenCalledOnce());
    expect(manager.installLocalPackage.mock.calls[0][0]).toEqual(
      { token: "opaque", label: "Local package" },
    );
    expect(screen.getByText("Installing local package…")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Install local package" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Remove KJV" })).toBeDisabled();
    settle({ code: "INSTALLED" });
    await waitFor(() => expect(onMutation).toHaveBeenCalledWith("INSTALLED", undefined));
    await waitFor(() => expect(manager.refresh).toHaveBeenCalledOnce());
    expect(await screen.findByText("Bible version installed.")).toBeInTheDocument();
    expect(manager.installLocalPackage).toHaveBeenCalledOnce();
  });

  it("reports already-installed without reopening the runtime", async () => {
    const manager = capability();
    manager.installLocalPackage.mockResolvedValueOnce({ code: "ALREADY_INSTALLED" });
    const { onMutation } = mount(manager);
    await screen.findByText("Library status: healthy");
    fireEvent.click(screen.getByRole("button", { name: "Install local package" }));
    expect(await screen.findByText(/already installed/)).toBeInTheDocument();
    expect(onMutation).not.toHaveBeenCalled();
  });

  it.each([
    ["CUVS", "KJV", "Left pane selection"],
    ["KJV", "CUVS", "Right pane selection"],
    ["CUVS", "CUVS", "Left and Right pane selections"],
  ])("confirms removal of %s with affected pane guidance", async (left, right, message) => {
    const manager = capability();
    mount(manager, left, right);
    await screen.findByText("Library status: healthy");
    fireEvent.click(screen.getByRole("button", { name: "Remove CUVS" }));
    const group = screen.getByRole("group", { name: "Confirm removal of CUVS" });
    expect(within(group).getByText(/Chinese Union \(CUVS\)/)).toBeInTheDocument();
    expect(within(group).getByText(new RegExp(message))).toBeInTheDocument();
    expect(within(group).getByText(/History and Research records are not deleted/)).toBeInTheDocument();
    fireEvent.click(within(group).getByRole("button", { name: "Confirm remove" }));
    await waitFor(() => expect(manager.removeWork).toHaveBeenCalledWith("CUVS"));
  });

  it("reports durable success followed by reopen failure without calling the mutation again", async () => {
    const manager = capability();
    mount(manager, "CUVS", "KJV", vi.fn(async () => { throw new Error("reopen failed"); }));
    await screen.findByText("Library status: healthy");
    fireEvent.click(screen.getByRole("button", { name: "Remove KJV" }));
    fireEvent.click(screen.getByRole("button", { name: "Confirm remove" }));
    expect(await screen.findByText(/library was updated, but the refreshed library could not be opened/)).toBeInTheDocument();
    expect(manager.removeWork).toHaveBeenCalledOnce();
    expect(manager.refresh).not.toHaveBeenCalled();
  });

  it("refreshes after a removal whose source cleanup is pending without hiding that result", async () => {
    const manager = capability();
    manager.removeWork.mockResolvedValueOnce({ code: "SOURCE_CLEANUP_PENDING" });
    const { onMutation } = mount(manager);
    await screen.findByText("Library status: healthy");
    fireEvent.click(screen.getByRole("button", { name: "Remove KJV" }));
    fireEvent.click(screen.getByRole("button", { name: "Confirm remove" }));
    await waitFor(() => expect(onMutation).toHaveBeenCalledWith("REMOVED", "KJV"));
    expect(await screen.findByText(/local cleanup has not completed/)).toBeInTheDocument();
  });

  it("never offers removal of the final installed Work", async () => {
    const manager = capability();
    manager.inspect.mockResolvedValueOnce({ status: "healthy", works: works.slice(0, 1) });
    mount(manager);
    await screen.findByText("Library status: healthy");
    expect(screen.getByRole("button", { name: "Remove CUVS" })).toBeDisabled();
  });
});

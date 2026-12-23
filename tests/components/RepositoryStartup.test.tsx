/** @vitest-environment jsdom */
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { RepositoryStartup } from "../../src/components/RepositoryStartup.js";

afterEach(cleanup);

describe("RepositoryStartup", () => {
  it("offers directory selection when there is no previous directory", () => {
    render(
      <RepositoryStartup
        checking={false}
        loading={false}
        error={null}
        previousDirectoryAvailable={false}
        onOpen={vi.fn()}
        onReopenPrevious={vi.fn()}
        onForgetPrevious={vi.fn()}
      />,
    );

    expect(
      screen.getByRole("button", { name: "Choose data directory" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Reopen previous directory" }),
    ).not.toBeInTheDocument();
  });

  it("offers reopen, choose another, and forget actions for a previous directory", () => {
    const onOpen = vi.fn();
    const onReopenPrevious = vi.fn();
    const onForgetPrevious = vi.fn();
    render(
      <RepositoryStartup
        checking={false}
        loading={false}
        error="The previous directory needs permission."
        previousDirectoryAvailable
        onOpen={onOpen}
        onReopenPrevious={onReopenPrevious}
        onForgetPrevious={onForgetPrevious}
      />,
    );

    expect(
      screen.getByRole("heading", { name: "Previous Bible data" }),
    ).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: "Reopen previous directory" }),
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Choose another directory" }),
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Forget previous directory" }),
    );

    expect(onReopenPrevious).toHaveBeenCalledOnce();
    expect(onOpen).toHaveBeenCalledWith({
      kind: "library",
      databaseFileName: "CUVS.db",
      manifestFileName: "CUVS.manifest.json",
    });
    expect(onForgetPrevious).toHaveBeenCalledOnce();
    expect(screen.getByRole("alert")).toHaveTextContent(
      "The previous directory needs permission.",
    );
  });

  it("keeps explicit legacy package opening with its filenames", () => {
    const onOpen = vi.fn();
    render(
      <RepositoryStartup
        checking={false}
        loading={false}
        error={null}
        previousDirectoryAvailable={false}
        onOpen={onOpen}
        onReopenPrevious={vi.fn()}
        onForgetPrevious={vi.fn()}
      />,
    );
    fireEvent.change(screen.getByLabelText("Directory type"), { target: { value: "legacy" } });
    fireEvent.click(screen.getByRole("button", { name: "Choose data directory" }));
    expect(onOpen).toHaveBeenCalledWith({
      kind: "legacy",
      databaseFileName: "CUVS.db",
      manifestFileName: "CUVS.manifest.json",
    });
  });
});

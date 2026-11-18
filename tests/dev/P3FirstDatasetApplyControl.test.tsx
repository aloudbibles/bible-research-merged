// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { P3FirstDatasetApplyControl } from "../../src/dev/P3FirstDatasetApplyControl.js";

describe("P3 first-dataset Apply control", () => {
  it("waits for the explicit user action before invoking Apply", async () => {
    const apply = vi.fn(async () => "P3_FIRST_DATASET_APPLIED");
    render(<P3FirstDatasetApplyControl apply={apply} />);

    expect(apply).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Apply P3 first dataset" }));
    expect((await screen.findByRole("status")).textContent).toContain(
      "P3_FIRST_DATASET_APPLIED",
    );
    expect(apply).toHaveBeenCalledTimes(1);
  });
});

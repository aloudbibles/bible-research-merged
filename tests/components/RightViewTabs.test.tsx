/** @vitest-environment jsdom */
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { RightViewTabs } from "../../src/features/formulaThemeChain/RightViewTabs.js";

afterEach(cleanup);

describe("RightViewTabs", () => {
  it("supports roving keyboard tabs and preserves the selected view", () => {
    const onChange = vi.fn();
    render(<RightViewTabs value="step-detail" onChange={onChange} />);

    const detail = screen.getByRole("tab", { name: "步骤详情" });
    const parallel = screen.getByRole("tab", { name: "平行经文" });
    expect(detail).toHaveAttribute("aria-selected", "true");
    expect(parallel).toHaveAttribute("tabindex", "-1");

    fireEvent.keyDown(detail, { key: "ArrowRight" });
    expect(onChange).toHaveBeenCalledWith("parallel-passage");

    fireEvent.keyDown(detail, { key: "End" });
    expect(onChange).toHaveBeenLastCalledWith("parallel-passage");
  });
});

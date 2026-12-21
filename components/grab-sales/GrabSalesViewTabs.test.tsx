import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { GrabSalesViewTabs } from "./GrabSalesViewTabs";

afterEach(cleanup);

describe("GrabSalesViewTabs", () => {
  it("exposes linked tabs and changes views with clicks and keyboard navigation", () => {
    const onChange = vi.fn();
    render(<GrabSalesViewTabs selectedView="entries" onChange={onChange} />);

    const entriesTab = screen.getByRole("tab", { name: "Daily entries" });
    const compareTab = screen.getByRole("tab", { name: "Compare branches" });
    expect(screen.getByRole("tablist", { name: "Grab Sales view" })).toHaveClass("mt-0");
    expect(entriesTab).toHaveAttribute("aria-selected", "true");
    expect(entriesTab).toHaveAttribute("aria-controls", "grab-sales-entries-panel");
    expect(compareTab).toHaveAttribute("aria-selected", "false");
    expect(compareTab).toHaveAttribute("aria-controls", "grab-sales-compare-panel");

    fireEvent.click(compareTab);
    expect(onChange).toHaveBeenCalledWith("compare");

    fireEvent.keyDown(entriesTab, { key: "ArrowRight" });
    expect(onChange).toHaveBeenLastCalledWith("compare");
    expect(compareTab).toHaveFocus();

    fireEvent.keyDown(compareTab, { key: "Home" });
    expect(onChange).toHaveBeenLastCalledWith("entries");
    expect(entriesTab).toHaveFocus();

    fireEvent.keyDown(entriesTab, { key: "End" });
    expect(onChange).toHaveBeenLastCalledWith("compare");
    expect(compareTab).toHaveFocus();
  });
});

import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buildGrabSaleEntry } from "@/lib/grab-sales";
import type { GrabSalesComparisonPrintRequest } from "./GrabSalesPrintReport";
import { GrabSalesComparison } from "./GrabSalesComparison";
import type { GrabSalesComparisonView } from "./_hooks/useGrabSalesComparison";

afterEach(cleanup);

const entries = [
  buildGrabSaleEntry({ date: "2026-11-02", numberOfOrders: 2, orderValue: 1000, merchantPromo: 0, adjustments: 0, branch: "Greenhills" }),
  buildGrabSaleEntry({ date: "2026-11-03", numberOfOrders: 5, orderValue: 5000, merchantPromo: 0, adjustments: 0, branch: "Shangri-la" }),
];

const baseValue: GrabSalesComparisonView = {
  branchA: "Greenhills",
  branchB: "Shangri-la",
  period: { start: "2026-11-01", end: "2026-11-30" },
};

type RenderOptions = {
  value?: GrabSalesComparisonView;
  onChange?: (next: GrabSalesComparisonView) => void;
  onPrint?: (request: GrabSalesComparisonPrintRequest) => void;
};

function renderComparison({ value = baseValue, onChange = vi.fn(), onPrint = vi.fn() }: RenderOptions = {}) {
  render(
    <GrabSalesComparison
      value={value}
      onChange={onChange}
      year={2026}
      fetchEntriesUrl={(params) => `/test?${params}`}
      onPrint={onPrint}
    />,
  );
  return { onChange, onPrint };
}

describe("GrabSalesComparison", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: true, json: async () => ({ entries }) }) as Response));
  });

  it("loads the compared period and shows both branches' totals", async () => {
    renderComparison();
    // The table renders empty while loading and fills in once the range lands.
    await waitFor(() => expect(screen.getByLabelText("Greenhills # Orders")).toHaveTextContent("2"));

    const fetchMock = vi.mocked(fetch);
    expect(String(fetchMock.mock.calls[0][0])).toContain("start=2026-11-01");
    expect(String(fetchMock.mock.calls[0][0])).toContain("end=2026-11-30");
    // One ranged request serves both sides: no branch filter is sent.
    expect(String(fetchMock.mock.calls[0][0])).not.toContain("branch=");

    expect(screen.getByRole("columnheader", { name: "Greenhills" })).toBeTruthy();
    expect(screen.getByRole("columnheader", { name: "Shangri-la" })).toBeTruthy();
    expect(screen.getByLabelText("Shangri-la # Orders")).toHaveTextContent("5");
    expect(screen.getByRole("cell", { name: "−3" })).toBeTruthy();
    expect(screen.getByText(/Shangri-la earns/)).toHaveTextContent("in total earnings");
  });

  it("swaps the sides when the other branch is picked, so a branch is never compared with itself", () => {
    const onChange = vi.fn();
    renderComparison({ onChange });
    fireEvent.change(screen.getByLabelText("Second branch"), { target: { value: "Greenhills" } });
    expect(onChange).toHaveBeenCalledWith({
      ...baseValue,
      branchA: "Shangri-la",
      branchB: "Greenhills",
    });
  });

  it("applies the month and full-year period presets from the toolbar year", () => {
    const onChange = vi.fn();
    renderComparison({ onChange });
    fireEvent.click(screen.getByRole("button", { name: "Mar" }));
    expect(onChange).toHaveBeenCalledWith({
      ...baseValue,
      period: { start: "2026-03-01", end: "2026-03-31" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Full year" }));
    expect(onChange).toHaveBeenCalledWith({
      ...baseValue,
      period: { start: "2026-01-01", end: "2026-12-31" },
    });
  });

  it("flags a reversed period and blocks printing", async () => {
    const onPrint = vi.fn();
    renderComparison({
      value: { ...baseValue, period: { start: "2026-11-30", end: "2026-11-01" } },
      onPrint,
    });
    expect(screen.getByRole("alert")).toHaveTextContent("start date must be on or before the end date");
    expect(screen.getByRole("button", { name: "Print comparison" })).toBeDisabled();
    // A reversed period is never fetched.
    expect(vi.mocked(fetch)).not.toHaveBeenCalled();
  });

  it("warns when both sides show the same branch", () => {
    renderComparison({ value: { ...baseValue, branchB: "Greenhills" } });
    expect(screen.getByRole("status")).toHaveTextContent("Both sides show Greenhills");
  });

  it("prints the comparison snapshot for the compared period", async () => {
    const onPrint = vi.fn();
    renderComparison({ onPrint });
    await waitFor(() => expect(screen.getByLabelText("Greenhills # Orders")).toHaveTextContent("2"));
    fireEvent.click(screen.getByRole("button", { name: "Print comparison" }));
    // The hook re-fetches the same range for the print snapshot, so the on-screen
    // entries are only a display concern and are not passed through as-is.
    expect(onPrint).toHaveBeenCalledWith({
      scope: "yearly",
      period: baseValue.period,
      branchA: "Greenhills",
      branchB: "Shangri-la",
      entries,
    } satisfies GrabSalesComparisonPrintRequest);
  });

  it("shows the fetch error instead of a comparison", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: false, json: async () => ({ error: "Forbidden" }) }) as Response));
    renderComparison();
    expect(await screen.findByRole("alert")).toHaveTextContent("Forbidden");
    expect(screen.getByRole("button", { name: "Print comparison" })).not.toBeDisabled();
  });
});

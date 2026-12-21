import { cleanup, render, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import ReportsDashboardAnalyticsCard from "./ReportsDashboardAnalyticsCard";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("ReportsDashboardAnalyticsCard", () => {
  it("reloads when the selected employer changes and when the filter is cleared", async () => {
    const comparison = {
      previousYear: { paid: "0.00", reportCount: 0 },
      currentYear: { paid: "0.00", reportCount: 0 },
    };
    const analytics = {
      previousYear: 2025,
      currentYear: 2026,
      currentMonth: 1,
      months: Array.from({ length: 12 }, (_, index) => ({
        month: index + 1,
        providers: { sss: comparison, pagibig: comparison, philhealth: comparison },
      })),
      totals: { sss: comparison, pagibig: comparison, philhealth: comparison },
    };
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => analytics,
    });
    vi.stubGlobal("fetch", fetchMock);

    const { rerender } = render(<ReportsDashboardAnalyticsCard employerId="" />);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(fetchMock).toHaveBeenLastCalledWith(
      "/api/reports/contributions/analytics",
      expect.objectContaining({ cache: "no-store" }),
    );

    rerender(<ReportsDashboardAnalyticsCard employerId="17" />);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    expect(fetchMock).toHaveBeenLastCalledWith(
      "/api/reports/contributions/analytics?employerId=17",
      expect.objectContaining({ cache: "no-store" }),
    );

    rerender(<ReportsDashboardAnalyticsCard employerId="" />);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(3));
    expect(fetchMock).toHaveBeenLastCalledWith(
      "/api/reports/contributions/analytics",
      expect.objectContaining({ cache: "no-store" }),
    );
  });
});

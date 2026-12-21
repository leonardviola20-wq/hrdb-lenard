import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import LoanPaymentAnalyticsCard from "./LoanPaymentAnalyticsCard";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("LoanPaymentAnalyticsCard", () => {
  it("reloads by employer and combines every payment year in one styled chart per provider", async () => {
    const latestYearMonths = Array.from({ length: 12 }, (_, index) => ({
      month: index + 1,
      providers: {
        SSS: { amountPaid: index === 2 ? "125.00" : "0.00", reportCount: index === 2 ? 1 : 0 },
        PAGIBIG: { amountPaid: index === 2 ? "25.00" : "0.00", reportCount: index === 2 ? 1 : 0 },
      },
    }));
    const oldestYearMonths = Array.from({ length: 12 }, (_, index) => ({
      month: index + 1,
      providers: {
        SSS: { amountPaid: index === 0 ? "75.00" : "0.00", reportCount: index === 0 ? 1 : 0 },
        PAGIBIG: { amountPaid: index === 0 ? "50.00" : "0.00", reportCount: index === 0 ? 1 : 0 },
      },
    }));
    const middleYearMonths = Array.from({ length: 12 }, (_, index) => ({
      month: index + 1,
      providers: {
        SSS: { amountPaid: index === 5 ? "40.00" : "0.00", reportCount: index === 5 ? 1 : 0 },
        PAGIBIG: { amountPaid: index === 5 ? "30.00" : "0.00", reportCount: index === 5 ? 1 : 0 },
      },
    }));
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        analytics: {
          providers: {
            SSS: { amountPaid: "240.00", reportCount: 3 },
            PAGIBIG: { amountPaid: "105.00", reportCount: 3 },
          },
          years: [
            { year: 2025, months: middleYearMonths },
            { year: 2026, months: latestYearMonths },
          ],
        },
      }),
    });
    vi.stubGlobal("fetch", fetchMock);
    const { rerender } = render(<LoanPaymentAnalyticsCard employerId="" />);

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    rerender(<LoanPaymentAnalyticsCard employerId="3" />);

    await waitFor(() =>
      expect(fetchMock).toHaveBeenLastCalledWith(
        "/api/reports/loan-payments/analytics?employerId=3",
        expect.objectContaining({ cache: "no-store" }),
      ));
    expect(await screen.findByRole("heading", { name: "SSS Loan Payments" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Pag-IBIG Loan Payments" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "SSS Loan Payments" }).parentElement?.parentElement).toHaveClass("xl:grid-cols-3");
      const sssChart = screen.getByRole("region", { name: "SSS yearly loan payment comparison" });
      const pagibigChart = screen.getByRole("region", { name: "Pag-IBIG yearly loan payment comparison" });
      expect(screen.getAllByRole("region", { name: /yearly loan payment comparison/ })).toHaveLength(2);

      const sssLines = Array.from(sssChart.querySelectorAll("polyline"));
      expect(sssLines.map((line) => line.getAttribute("stroke"))).toEqual(["#2563eb", "#1d4ed8"]);
      expect(sssLines.map((line) => line.getAttribute("stroke-dasharray"))).toEqual([null, "5 4"]);

      const pagibigLines = Array.from(pagibigChart.querySelectorAll("polyline"));
      expect(pagibigLines.map((line) => line.getAttribute("stroke"))).toEqual(["#059669", "#047857"]);
      expect(pagibigLines.map((line) => line.getAttribute("stroke-dasharray"))).toEqual([null, "5 4"]);
      expect(screen.getByLabelText("SSS chart legend")).not.toHaveTextContent("0026");
      expect(screen.getByLabelText("SSS chart legend")).toHaveTextContent("2025");
      expect(screen.getByLabelText("SSS chart legend")).toHaveTextContent("2026");
      expect(screen.getByLabelText("Pag-IBIG chart legend")).not.toHaveTextContent("0026");
      expect(screen.getByLabelText("Pag-IBIG chart legend")).toHaveTextContent("2025");
      expect(screen.getByLabelText("Pag-IBIG chart legend")).toHaveTextContent("2026");
    expect(screen.queryByLabelText("From")).not.toBeInTheDocument();
    expect(screen.queryByText("All providers:")).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Loan Payment Analytics" })).not.toBeInTheDocument();
  });
});

import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { Report } from "../shared/types";
import { useSssReportForm } from "./useSssReportForm";

afterEach(cleanup);

function report(
  id: number,
  employerId: number,
  applicableMonth: number,
  applicableYear: number,
  amountPaid: string | null = null,
): Report {
  return {
    id,
    kind: "CONTRIBUTION",
    employerId,
    employerName: `Employer ${employerId}`,
    employerAddress: null,
    employerSssNumber: null,
    prn: `PRN-${id}`,
    applicableMonth,
    applicableYear,
    amountDue: "100.00",
    amountPaid,
    paymentType: amountPaid ? "Cash" : null,
    payDate: amountPaid ? "2026-01-15T00:00:00.000Z" : null,
    sssBranch: null,
    transactionReference: null,
    createdAt: "2026-01-15T00:00:00.000Z",
    createdBy: null,
    creator: null,
    entries: [],
  };
}

function useForm(defaultToPreviousMonth: boolean, reports: Report[] = []) {
  return useSssReportForm({
    kind: "CONTRIBUTION",
    selectedEmployerId: "2",
    currentMonth: 1,
    currentYear: 2026,
    defaultToPreviousMonth,
    reports,
    employers: [],
    setError: () => {},
    setNotice: () => {},
  });
}

describe("useSssReportForm month defaults", () => {
  it("defaults the direct contribution form to December of the previous year", () => {
    const { result } = renderHook(() => useForm(true));

    expect(result.current.draft.month).toBe("12");
    expect(result.current.draft.year).toBe("2025");

    act(() => result.current.resetReportDraft());
    expect(result.current.draft.month).toBe("12");
    expect(result.current.draft.year).toBe("2025");
  });

  it("preserves the current month default for other entry points", () => {
    const { result } = renderHook(() => useForm(false));

    expect(result.current.draft.month).toBe("1");
    expect(result.current.draft.year).toBe("2026");
  });

  it("clears an occupied previous-month default after reports load", () => {
    const { result, rerender } = renderHook(
      ({ reports }) => useForm(true, reports),
      { initialProps: { reports: [] as Report[] } },
    );

    expect(result.current.draft.month).toBe("12");
    rerender({ reports: [report(1, 2, 12, 2025)] });
    expect(result.current.draft.month).toBe("");

    act(() => result.current.resetReportDraft());
    expect(result.current.draft.month).toBe("");
  });

  it("only marks months used by this employer and selected year, regardless of payment status", () => {
    const { result } = renderHook(() => useForm(true, [
      report(1, 2, 12, 2025),
      report(2, 2, 1, 2025, "100.00"),
      report(3, 3, 2, 2025),
      report(4, 2, 4, 2026),
    ]));

    expect(result.current.existingContributionReportMonths).toEqual(new Set([12, 1]));
  });

  it("clears the selected month when changing to a year where it already has a report", () => {
    const { result } = renderHook(() => useForm(true, [report(1, 2, 12, 2026)]));

    act(() => result.current.setDraft((current) => ({ ...current, year: "2026" })));
    expect(result.current.draft.month).toBe("");
  });

  it("preserves the existing period while editing a report", () => {
    const existingReport = report(1, 2, 12, 2025);
    const { result } = renderHook(() => useForm(true, [existingReport]));

    act(() => result.current.openReportEdit(existingReport));

    expect(result.current.editReport?.id).toBe(existingReport.id);
    expect(result.current.draft.month).toBe("12");
  });
});

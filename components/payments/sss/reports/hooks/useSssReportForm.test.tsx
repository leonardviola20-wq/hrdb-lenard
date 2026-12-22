import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { DraftEntry, Employee, Employer, Report, ReportableLoanAccount } from "../shared/types";
import { useSssReportForm } from "./useSssReportForm";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function report(
  id: number,
  employerId: number,
  applicableMonth: number,
  applicableYear: number,
  amountPaid: string | null = null,
  kind: Report["kind"] = "CONTRIBUTION",
): Report {
  return {
    id,
    kind,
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

function useForm(
  defaultToPreviousMonth: boolean,
  reports: Report[] = [],
  kind: Report["kind"] = "CONTRIBUTION",
  employers: Employer[] = [],
  setError: (message: string) => void = () => {},
  setNotice: (message: string) => void = () => {},
) {
  return useSssReportForm({
    kind,
    selectedEmployerId: "2",
    currentMonth: 1,
    currentYear: 2026,
    defaultToPreviousMonth,
    reports,
    employers,
    setError,
    setNotice,
  });
}

function loanAccount(loanId: string, employeeId: number, employeeName: string): ReportableLoanAccount {
  return {
    key: `loan:${loanId}`,
    employeeId,
    employeeCode: `EMP-${employeeId}`,
    employeeName,
    employeeSssNumber: null,
    employeeEmployerId: 2,
    employeeEmployerName: "Employer 2",
    loanId,
    sssLoanId: null,
    loanAccountNumber: `ACCOUNT-${loanId}`,
    loanType: null,
    loanDate: null,
    loanAmount: null,
    monthlyAmortization: "100.00",
    monthlyPayment: "100.00",
    status: "ACTIVE",
  };
}

function employeeRecord(id: number, firstName: string, lastName: string): Employee {
  return {
    id,
    employeeCode: `EMP-${id}`,
    firstName,
    middleName: null,
    lastName,
    sssNumber: null,
    status: "Active",
    employerId: 2,
    employerName: "Employer 2",
  };
}

function draftEntry(employeeId: number, employeeName: string): DraftEntry {
  return {
    employeeId,
    employeeCode: `EMP-${employeeId}`,
    employeeName,
    employeeSssNumber: null,
    employeeEmployerId: 2,
    employeeEmployerName: "Employer 2",
    monthlySalaryCredit: null,
    loanAmount: "",
  };
}

function employerRecord(): Employer {
  return {
    id: 2,
    name: "Employer 2",
    shortAddress: null,
    longAddress: null,
    sss: null,
    employees: [],
  };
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

  it("clears an occupied Loan default month after reports load", () => {
    const { result, rerender } = renderHook(
      ({ reports }) => useForm(false, reports, "LOAN"),
      { initialProps: { reports: [] as Report[] } },
    );

    expect(result.current.draft.month).toBe("1");
    rerender({ reports: [report(1, 2, 1, 2026, null, "LOAN")] });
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

describe("useSssReportForm Contribution entry ordering", () => {
  it("inserts a manually added employee in employee-name order", () => {
    const { result } = renderHook(() => useForm(false, [], "CONTRIBUTION", [employerRecord()]));

    act(() => {
      result.current.setEntries([draftEntry(1, "Zulu, Zoe")]);
      result.current.setPendingEmployee(employeeRecord(2, "Amy", "Able"));
      result.current.setRangePickerTarget("new");
    });
    act(() => result.current.selectContributionRange(10000));

    expect(result.current.entries.map((entry) => entry.employeeName)).toEqual([
      "Able, Amy",
      "Zulu, Zoe",
    ]);
  });

  it("sorts newly added Add All employees together with existing entries", async () => {
    const { result } = renderHook(() => useForm(false, [], "CONTRIBUTION", [employerRecord()]));
    act(() => result.current.setEntries([draftEntry(1, "Miller, Mo")]));
    vi.spyOn(window, "confirm").mockReturnValue(true);
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(JSON.stringify({
      employees: [
        employeeRecord(3, "Zoe", "Smith"),
        employeeRecord(2, "Amy", "Brown"),
      ],
    }), { status: 200 }));

    await act(async () => {
      await result.current.addAllEmployees(async () => []);
    });

    expect(result.current.entries.map((entry) => entry.employeeName)).toEqual([
      "Brown, Amy",
      "Miller, Mo",
      "Smith, Zoe",
    ]);
  });
});

describe("useSssReportForm Loan entry ordering", () => {
  it("refreshes selected loan rows in employee-name order after each addition", () => {
    const { result } = renderHook(() => useForm(false, [], "LOAN"));

    act(() => result.current.addSelectedEmployee([
      loanAccount("z", 1, "Zoë Smith"),
      loanAccount("b", 2, "Bob Jones"),
    ], ["loan:z", "loan:b"]));
    act(() => result.current.addSelectedEmployee([
      loanAccount("a", 3, "alice Brown"),
    ], ["loan:a"]));

    expect(result.current.entries.map((entry) => entry.employeeName)).toEqual([
      "alice Brown",
      "Bob Jones",
      "Zoë Smith",
    ]);
  });
});

describe("useSssReportForm Add Prev", () => {
  it("uses reports returned by the refresh on the first click and skips existing employees", async () => {
    const employer: Employer = {
      id: 2,
      name: "Employer 2",
      shortAddress: null,
      longAddress: null,
      sss: null,
      employees: [],
    };
    const savedEntry = (employeeId: number, employeeName: string): Report["entries"][number] => ({
      id: employeeId,
      employeeId,
      employeeCode: `EMP-${employeeId}`,
      employeeName,
      employeeSssNumber: null,
      employeeEmployerId: employer.id,
      employeeEmployerName: employer.name,
      monthlySalaryCredit: 10000,
      loanAmount: "",
      salaryRange: null,
      employeeSs: "0.00",
      employerSs: "0.00",
      employeeMpf: "0.00",
      employerMpf: "0.00",
      ec: "0.00",
      totalAmount: "0.00",
    });
    const previousReport: Report = {
      ...report(5, employer.id, 11, 2025),
      entries: [
        savedEntry(1, "Zulu, Zoe"),
        savedEntry(2, "Able, Amy"),
      ],
    };
    const alreadySelected = {
      employeeId: 1,
      employeeCode: "EMP-1",
      employeeName: "Zulu, Zoe",
      employeeSssNumber: null,
      employeeEmployerId: employer.id,
      employeeEmployerName: employer.name,
      monthlySalaryCredit: 5000,
      loanAmount: "",
    };
    const reloadReports = vi.fn(async (employerId: number) => {
      expect(employerId).toBe(employer.id);
      return [previousReport];
    });
    const setError = vi.fn();
    const { result: form } = renderHook(() =>
      useForm(true, [], "CONTRIBUTION", [employer], setError),
    );

    expect(form.current.draft).toMatchObject({ employerId: "2", month: "12", year: "2025" });
    act(() => form.current.setEntries([alreadySelected]));
    await act(async () => {
      await form.current.addPreviousEntries(async () => [], reloadReports);
    });

    expect(reloadReports).toHaveBeenCalledOnce();
    expect(setError).toHaveBeenLastCalledWith("");
    expect(form.current.entries.map((entry) => entry.employeeId)).toEqual([2, 1]);
    expect(form.current.entries[0]).toMatchObject({
      employeeName: "Able, Amy",
      monthlySalaryCredit: null,
      loanAmount: "",
    });
  });

  it("skips previous-month entries for deleted employees and names them in the notice", async () => {
    const employer: Employer = {
      id: 2,
      name: "Employer 2",
      shortAddress: null,
      longAddress: null,
      sss: null,
      employees: [],
    };
    const savedEntry = (id: number, employeeId: number | null, employeeName: string, employeeCode = `EMP-${id}`): Report["entries"][number] => ({
      id,
      employeeId,
      employeeCode,
      employeeName,
      employeeSssNumber: null,
      employeeEmployerId: employer.id,
      employeeEmployerName: employer.name,
      monthlySalaryCredit: 10000,
      loanAmount: "",
      salaryRange: null,
      employeeSs: "0.00",
      employerSs: "0.00",
      employeeMpf: "0.00",
      employerMpf: "0.00",
      ec: "0.00",
      totalAmount: "0.00",
    });
    const previousReport: Report = {
      ...report(5, employer.id, 11, 2025),
      entries: [
        savedEntry(2, 2, "Able, Amy"),
        savedEntry(21, null, "Oreta, Marlon B.", "EMP-00086"),
        savedEntry(22, null, "Pabona, Referdo E.", "EMP-00094"),
      ],
    };
    const reloadReports = vi.fn(async () => [previousReport]);
    const setError = vi.fn();
    const setNotice = vi.fn();
    const { result: form } = renderHook(() =>
      useForm(true, [], "CONTRIBUTION", [employer], setError, setNotice),
    );

    await act(async () => {
      await form.current.addPreviousEntries(async () => [], reloadReports);
    });

    // Only the valid employee is copied; the draft API rejects non-positive employee ids.
    expect(form.current.entries.map((entry) => entry.employeeId)).toEqual([2]);
    expect(form.current.entries.every((entry) => Number.isSafeInteger(entry.employeeId) && entry.employeeId > 0)).toBe(true);
    expect(setNotice).toHaveBeenLastCalledWith(
      "Added 1 employee from November 2025. Enter their MSC to complete the report. Skipped 2 former employees no longer in the employee list: Oreta, Marlon B., Pabona, Referdo E..",
    );
  });
});

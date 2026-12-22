import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SssListReportEditDialog } from "./ListReportEditDialog";
import type { ContributionReport } from "@/components/payments/contributions/types";
import type { Report } from "../shared/types";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const row: ContributionReport = {
  id: 21,
  employerName: "Example Employer",
  employerSssNumber: "01-2345678-9",
  prn: "PRN-2026-10",
  applicableMonth: 10,
  applicableYear: 2026,
  amountDue: "240.00",
  amountPaid: null,
  entries: [
    { id: 1, employeeName: "Dela Cruz, Juan P.", employeeSssNumber: "34-1234567-8", employeeSs: "180.00", employerSs: "120.00", ec: "60.00", totalAmount: "240.00" },
  ],
};

const loanReport: Report = {
  id: 31,
  kind: "LOAN",
  employerId: 4,
  employerName: "Example Employer",
  employerAddress: "1 Main Street",
  employerSssNumber: "01-2345678-9",
  prn: "PRN-LOAN-2026-10",
  applicableMonth: 10,
  applicableYear: 2026,
  amountDue: "150.00",
  amountPaid: null,
  paymentType: null,
  payDate: null,
  sssBranch: null,
  transactionReference: null,
  createdAt: "2026-10-01T00:00:00.000Z",
  createdBy: null,
  creator: null,
  entries: [{
    id: 101,
    employeeId: 9,
    employeeCode: "E-9",
    employeeName: "Dela Cruz, Juan P.",
    employeeSssNumber: "34-1234567-8",
    employeeEmployerId: 4,
    employeeEmployerName: "Example Employer",
    sssLoanId: 12,
    loanAccountNumber: "LAN-12",
    monthlySalaryCredit: null,
    loanAmount: "150.00",
    salaryRange: null,
    employeeSs: "0",
    employerSs: "0",
    employeeMpf: "0",
    employerMpf: "0",
    ec: "0",
    totalAmount: "150.00",
    loanType: "S",
    loanDate: "2026-01-01",
  }],
};

describe("Contribution list Edit SSS Report dialog", () => {
  it("opens with the report heading, subtitle, and employee breakdown", async () => {
    render(
      <SssListReportEditDialog
        row={row}
        refreshSssRecords={async () => { }}
        setNotice={vi.fn()}
        onClose={vi.fn()}
      />,
    );

    expect(screen.getByRole("heading", { name: "Edit SSS Report" })).toBeInTheDocument();
    expect(screen.getByText("Correct the report information and employee breakdown.")).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText("Dela Cruz, Juan P.")).toBeInTheDocument());
    expect(screen.getByDisplayValue("PRN-2026-10")).toBeInTheDocument();
    expect(screen.getByText("Employee Entries")).toBeInTheDocument();
  });

  it("updates a saved loan report through the shared SSS report endpoint", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: vi.fn().mockResolvedValue({}),
    });
    vi.stubGlobal("fetch", fetchMock);
    vi.spyOn(window, "confirm").mockReturnValue(true);
    const onSaved = vi.fn();

    render(
      <SssListReportEditDialog
        report={loanReport}
        refreshSssRecords={async () => { }}
        setNotice={vi.fn()}
        onSaved={onSaved}
        onClose={vi.fn()}
      />,
    );

    await screen.findByDisplayValue("PRN-LOAN-2026-10");
    expect(screen.getByText("Loan Account Number")).toBeInTheDocument();
    expect(screen.getAllByDisplayValue("150.00")).toHaveLength(2);

    fireEvent.click(screen.getByRole("button", { name: "Review" }));
    fireEvent.click(screen.getByRole("button", { name: "Update Report" }));

    await waitFor(() => expect(onSaved).toHaveBeenCalledOnce());
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/reports/sss/31",
      expect.objectContaining({ method: "PUT" }),
    );
    const requestBody = JSON.parse(String(fetchMock.mock.calls[0][1]?.body)) as { kind: string; entries: { sssLoanId: number }[] };
    expect(requestBody.kind).toBe("LOAN");
    expect(requestBody.entries[0].sssLoanId).toBe(12);
  });
});

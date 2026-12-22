import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ReportSavedView } from "./ReportsTables";
import { ViewReportModal } from "../dialogs/ViewReportModal";
import type { Report } from "../shared/types";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const report: Report = {
  id: 12,
  kind: "CONTRIBUTION",
  employerId: 2,
  employerName: "Basirat OPC",
  employerAddress: "1 Main Street",
  employerSssNumber: "1234567890",
  prn: "PRN-123",
  applicableMonth: 1,
  applicableYear: 2025,
  amountDue: "210.00",
  amountPaid: "210.00",
  paymentType: "Cash",
  payDate: "2025-01-05T00:00:00.000Z",
  sssBranch: "Manila",
  transactionReference: "TX-456",
  createdAt: "2025-01-06T00:00:00.000Z",
  createdBy: null,
  creator: null,
  entries: [{
    id: 4,
    employeeId: 5,
    employeeCode: "E-5",
    employeeName: "Ada Employee",
    employeeSssNumber: "9876543210",
    monthlySalaryCredit: 20000,
    loanAmount: "0",
    salaryRange: null,
    employeeSs: "90",
    employerSs: "110",
    employeeMpf: "0",
    employerMpf: "0",
    ec: "10",
    totalAmount: "210",
  }],
};

const loanReport: Report = {
  ...report,
  id: 13,
  kind: "LOAN",
  entries: report.entries.map((entry) => ({
    ...entry,
    loanAccountNumber: "LN-100",
    loanType: "S",
    loanDate: "2025-01-15",
  })),
};

describe("ReportSavedView mobile layout", () => {
  it("shows the requested payment details and formats Pay Date", () => {
    const { container } = render(<ReportSavedView report={report} />);

    expect(screen.queryByText("Basirat OPC")).not.toBeInTheDocument();
    expect(screen.queryByText("1234567890")).not.toBeInTheDocument();
    expect(screen.queryByText("Employer")).not.toBeInTheDocument();
    expect(screen.queryByText("SSS Number:")).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Report Details" })).toBeInTheDocument();
    expect(screen.getByText("PRN:")).toBeInTheDocument();
    expect(screen.getByText("Month:")).toBeInTheDocument();
    expect(screen.getByText("January 2025")).toBeInTheDocument();
    expect(screen.getByText("SS:")).toBeInTheDocument();
    expect(screen.getByText("EC:")).toBeInTheDocument();
    expect(screen.getByText("Amount Due:")).toBeInTheDocument();
    expect(screen.queryByText("Application Date:")).not.toBeInTheDocument();
    const paymentDetailsHeading = screen.getByRole("heading", { name: "Payment Details" });
    expect(paymentDetailsHeading.parentElement?.parentElement).toHaveClass("hidden", "sm:block");
    expect(screen.getByText("Amount Paid:")).toBeInTheDocument();
    expect(screen.getByText("Branch:")).toBeInTheDocument();
    expect(screen.getByText("Ref#:")).toBeInTheDocument();
    expect(screen.getByText("Pay Type:")).toBeInTheDocument();
    expect(screen.getByText("Pay Date:")).toBeInTheDocument();
    expect(screen.getByText("01/05/2025")).toBeInTheDocument();
    expect(screen.queryByText("2025-01-05T00:00:00.000Z")).not.toBeInTheDocument();

    const mobileDetails = container.querySelector(".sss-contribution-report-details");
    if (!(mobileDetails instanceof HTMLElement)) throw new Error("Report details not rendered");
    expect(mobileDetails).toHaveClass("rounded-xl", "border", "bg-white", "gap-3", "p-3");
    expect(mobileDetails).not.toHaveClass("sm:gap-4", "sm:p-4");
    expect(mobileDetails).not.toHaveClass("shadow-sm");
    expect(within(mobileDetails).queryByText("Total Employees")).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Employee contributions" })).not.toBeInTheDocument();
    const reportDetail = screen.getByRole("heading", { name: "Report Details" }).parentElement;
    if (!(reportDetail instanceof HTMLElement)) throw new Error("Report Details section not rendered");
    expect(Array.from(reportDetail.querySelectorAll(".sss-contribution-inline-info > span:first-child")).map((label) => label.textContent?.trim())).toEqual([
      "Month:",
      "PRN:",
      "SS:",
      "EC:",
      "Amount Due:",
    ]);
    const reportDetailRows = Array.from(reportDetail.querySelectorAll(".sss-contribution-inline-info"));
    expect(reportDetailRows[0]).toHaveClass("sm:row-start-1", "sm:col-start-1");
    expect(reportDetailRows[0]).toHaveClass("sss-contribution-print-left-result");
    expect(reportDetailRows[1]).toHaveClass("sm:row-start-2", "sm:col-start-1");
    expect(reportDetailRows[1]).toHaveClass("sss-contribution-print-left-result");
    expect(reportDetailRows[2]).toHaveClass("sm:row-start-1", "sm:col-start-2");
    expect(reportDetailRows[3]).toHaveClass("sm:row-start-2", "sm:col-start-2");
    expect(reportDetailRows[4]).toHaveClass("sm:row-start-3", "sm:col-start-2");
    const periodInfo = within(reportDetail).getByText("January 2025").parentElement;
    if (!(periodInfo instanceof HTMLElement)) throw new Error("Month row not rendered");
    expect(periodInfo).toHaveTextContent("Month: January 2025");
    expect(periodInfo).toHaveClass("grid", "grid-cols-[7rem_minmax(0,1fr)]");
    expect(within(reportDetail).getByText("₱200.00")).toHaveClass("text-right");
    expect(within(reportDetail).getByText("₱10.00")).toHaveClass("text-right");
    expect(within(reportDetail).getByText("₱210.00")).toHaveClass("text-right", "font-bold", "tabular-nums");
    expect(within(reportDetail).getByText("₱200.00")).toBeInTheDocument();
    expect(within(reportDetail).getByText("₱10.00")).toBeInTheDocument();
    const paymentDetails = paymentDetailsHeading.parentElement;
    if (!(paymentDetails instanceof HTMLElement)) throw new Error("Payment Details section not rendered");
    expect(Array.from(paymentDetails.querySelectorAll(".sss-contribution-inline-info > span:first-child")).map((label) => label.textContent?.trim())).toEqual([
      "Pay Date:",
      "Ref#:",
      "Pay Type:",
      "Branch:",
      "Amount Paid:",
    ]);
    const paymentDetailRows = Array.from(paymentDetails.querySelectorAll(".sss-contribution-inline-info"));
    expect(paymentDetailRows[0]).toHaveClass("sm:row-start-1", "sm:col-start-1");
    expect(paymentDetailRows[0]).toHaveClass("sss-contribution-print-left-result");
    expect(paymentDetailRows[1]).toHaveClass("sm:row-start-1", "sm:col-start-2");
    const contributionReferenceValue = paymentDetailRows[1].querySelector("span:last-child");
    if (!(contributionReferenceValue instanceof HTMLSpanElement)) throw new Error("Contribution Ref# value not rendered");
    expect(contributionReferenceValue).toHaveClass("text-right");
    expect(paymentDetailRows[2]).toHaveClass("sm:row-start-2", "sm:col-start-1");
    expect(paymentDetailRows[2]).toHaveClass("sss-contribution-print-left-result");
    expect(paymentDetailRows[3]).toHaveClass("sm:row-start-2", "sm:col-start-2");
    const contributionBranchValue = paymentDetailRows[3].querySelector("span:last-child");
    if (!(contributionBranchValue instanceof HTMLSpanElement)) throw new Error("Contribution Branch value not rendered");
    expect(contributionBranchValue).toHaveClass("text-right");
    expect(paymentDetailRows[4]).toHaveClass("sm:row-start-3", "sm:col-start-2");
    expect(within(paymentDetails).getByText("₱210.00")).toBeInTheDocument();
    expect(within(paymentDetails).getByText("₱210.00")).toHaveClass("text-right", "font-bold", "tabular-nums");

    const table = container.querySelector(".sss-contribution-report-table table");
    if (!(table instanceof HTMLElement)) throw new Error("Report employee table not rendered");
    const headers = Array.from(table.querySelectorAll("thead th"));
    expect(headers.map((header) => header.textContent?.trim()).filter((label) => label !== "Amount")).toEqual([
      "#",
      "Name",
      "SS Number",
      "SS",
      "EC",
      "Total Contribution",
    ]);
    expect(headers.find((header) => header.textContent?.trim() === "Name")?.className).not.toContain("hidden");
    expect(headers.find((header) => header.textContent?.trim() === "Amount")?.className).toContain("sm:hidden");
    expect(headers.find((header) => header.textContent?.trim() === "SS Number")?.className).toContain("hidden");
    expect(within(table).getByText("Ada Employee")).toBeInTheDocument();
    const totalsRow = table.querySelector("tfoot tr");
    if (!(totalsRow instanceof HTMLElement)) throw new Error("Contribution totals row not rendered");
    const totalCells = Array.from(totalsRow.querySelectorAll("th, td"));
    expect(totalCells).toHaveLength(4);
    expect(totalCells[0]).toHaveAttribute("colspan", "3");
    expect(totalCells[0]).toHaveTextContent("Total Employees: 1");
    expect(totalCells[1]).toHaveTextContent("₱200.00");
    expect(totalCells[2]).toHaveTextContent("₱10.00");
    expect(totalCells[3]).toHaveTextContent("₱210.00");
    expect(totalCells.slice(1).every((cell) => cell.classList.contains("text-right"))).toBe(true);
    const mobileTotals = container.querySelector(".sss-contribution-mobile-totals");
    if (!(mobileTotals instanceof HTMLElement)) throw new Error("Mobile contribution totals not rendered");
    expect(mobileTotals).toHaveTextContent("Total Employees: 1");
    expect(mobileTotals).toHaveTextContent("SS");
    expect(mobileTotals).toHaveTextContent("₱200.00");
    expect(mobileTotals).toHaveTextContent("EC");
    expect(mobileTotals).toHaveTextContent("₱10.00");
    expect(mobileTotals).toHaveTextContent("Total Contribution");
    expect(mobileTotals).toHaveTextContent("₱210.00");
  });

  it("sums SS and EC across employees in the bottom totals", () => {
    const reportWithTwoEmployees: Report = {
      ...report,
      amountDue: "465.00",
      entries: [
        ...report.entries,
        {
          ...report.entries[0],
          id: 5,
          employeeId: 6,
          employeeCode: "E-6",
          employeeName: "Grace Employee",
          employeeSs: "100",
          employerSs: "100",
          employeeMpf: "20",
          employerMpf: "30",
          ec: "5",
          totalAmount: "255",
        },
      ],
    };
    const { container } = render(<ReportSavedView report={reportWithTwoEmployees} />);
    const totalsRow = container.querySelector(".sss-contribution-saved-table tfoot tr");
    if (!(totalsRow instanceof HTMLElement)) throw new Error("Contribution totals row not rendered");
    const totalCells = Array.from(totalsRow.querySelectorAll("th, td"));

    expect(totalCells[0]).toHaveTextContent("Total Employees: 2");
    expect(totalCells[1]).toHaveTextContent("₱450.00");
    expect(totalCells[2]).toHaveTextContent("₱15.00");
    expect(totalCells[3]).toHaveTextContent("₱465.00");
    const mobileTotals = container.querySelector(".sss-contribution-mobile-totals");
    if (!(mobileTotals instanceof HTMLElement)) throw new Error("Mobile contribution totals not rendered");
    expect(mobileTotals).toHaveTextContent("₱450.00");
    expect(mobileTotals).toHaveTextContent("₱15.00");
  });

  it("keeps employer details clean and places Added by, Print, and Close in the footer", () => {
    const { container } = render(<ViewReportModal report={report} onClose={() => undefined} />);
    const dialog = screen.getByRole("dialog", { name: "SSS Contribution Report" });
    const subtitle = dialog.querySelector("#sss-modal-title + p");
    const addedBy = within(dialog).getByText(/Added by/);
    const printButton = within(dialog).getByRole("button", { name: "Print contribution report" });
    const footer = container.querySelector(".sss-contribution-report-footer");
    const employerHeader = container.querySelector(".sss-contribution-report-modal-header");
    if (!(footer instanceof HTMLElement)) throw new Error("Contribution report footer not rendered");
    if (!(employerHeader instanceof HTMLElement)) throw new Error("Contribution report header not rendered");
    const closeButton = within(footer).getByRole("button", { name: "Close" });

    expect(dialog).toHaveClass("max-w-6xl");
    expect(dialog).not.toHaveClass("max-w-[min(96vw,1600px)]");
    expect(subtitle).toBeNull();
    expect(footer).toContainElement(addedBy);
    expect(addedBy.parentElement).not.toHaveClass("hidden");
    expect(addedBy.parentElement).toHaveClass("text-[11px]");
    expect(printButton).toHaveClass("hidden", "sm:inline-flex");
    expect(within(employerHeader).getByText("Basirat OPC")).toBeInTheDocument();
    expect(within(employerHeader).getByText("1 Main Street")).toBeInTheDocument();
    const employerHeaderDetails = Array.from(employerHeader.querySelectorAll("p")).map((detail) => detail.textContent?.trim());
    expect(employerHeaderDetails).toEqual(["1234567890", "Basirat OPC", "1 Main Street"]);
    const sssNumber = employerHeader.querySelector("p");
    if (!(sssNumber instanceof HTMLElement)) throw new Error("Employer SSS Number not rendered");
    expect(sssNumber).toHaveClass("text-base", "font-bold");
    expect(employerHeader).not.toHaveTextContent("SSS Number:");
    expect(employerHeader).not.toHaveTextContent("January 2025");
    expect(employerHeader).not.toHaveTextContent("PRN-123");
    expect(printButton.parentElement).toBe(closeButton.parentElement);
    expect(container.querySelector("#sss-contribution-report-print-overlay")).not.toBeNull();
    expect(container.querySelector(".sss-contribution-report-details")).not.toBeNull();
  });

  it("includes the employer and employee MPF amounts in the SS total", () => {
    const reportWithMpf: Report = {
      ...report,
      entries: report.entries.map((entry) => ({ ...entry, employeeMpf: "15.25", employerMpf: "24.75" })),
    };
    render(<ReportSavedView report={reportWithMpf} />);

    const reportDetail = screen.getByRole("heading", { name: "Report Details" }).parentElement;
    if (!(reportDetail instanceof HTMLElement)) throw new Error("Report Details section not rendered");
    expect(within(reportDetail).getByText("₱240.00")).toBeInTheDocument();
  });

  it("shows stacked contribution rows on mobile and prints the current report directly", () => {
    const print = vi.spyOn(window, "print").mockImplementation(() => undefined);
    const { container } = render(<ViewReportModal report={report} onClose={() => undefined} />);

    const mobileList = screen.getByRole("list", { name: "Employee contributions mobile list" });
    expect(mobileList).toHaveTextContent("Ada Employee");
    expect(mobileList).toHaveTextContent("9876543210");
    expect(mobileList).not.toHaveTextContent("SSS Number:");
    expect(mobileList).not.toHaveTextContent("Employee 1");
    expect(mobileList).toHaveTextContent("210.00");
    expect(container.querySelector(".sss-contribution-saved-table table")).toHaveClass("hidden", "sm:table");

    fireEvent.click(screen.getByRole("button", { name: "Print contribution report" }));
    expect(print).toHaveBeenCalledOnce();
    expect(screen.queryByText("Print preview")).not.toBeInTheDocument();
  });

  it("shows compact loan report details with stacked mobile entries and print controls", () => {
    const { container } = render(<ViewReportModal report={loanReport} onClose={() => undefined} />);
    const dialog = screen.getByRole("dialog", { name: "SSS Loan Report" });
    const addedBy = within(dialog).getByText(/Added by/);
    const paymentDetails = within(dialog).getByRole("heading", { name: "Payment Details" });
    const printButton = within(dialog).getByRole("button", { name: "Print loan report" });

    expect(within(dialog).getByText("Basirat OPC")).toHaveClass("text-sm");
    expect(addedBy.parentElement).not.toHaveClass("hidden", "sm:flex");
    expect(addedBy.parentElement).toHaveClass("text-sm");
    expect(paymentDetails.parentElement?.parentElement).toHaveClass("hidden", "sm:block");
    expect(container.querySelector("#sss-loan-report-print-overlay")).not.toBeNull();
    expect(within(dialog).getByText("1234567890")).toBeInTheDocument();
    expect(within(dialog).getByText("PRN:")).toBeInTheDocument();
    expect(within(dialog).getByText("Month:")).toBeInTheDocument();
    expect(within(dialog).getByText("Amount Due:")).toBeInTheDocument();
    expect(within(dialog).getByText("Amount Paid:")).toBeInTheDocument();
    expect(within(dialog).getByText("Ref#:")).toBeInTheDocument();
    const referenceRow = within(dialog).getByText("Ref#:").parentElement;
    if (!(referenceRow instanceof HTMLElement)) throw new Error("Ref# row not rendered");
    const referenceValue = referenceRow.querySelector("span:last-child");
    if (!(referenceValue instanceof HTMLSpanElement)) throw new Error("Ref# value not rendered");
    expect(referenceValue).toHaveClass("text-right");
    const branchRow = within(dialog).getByText("Branch:").parentElement;
    if (!(branchRow instanceof HTMLElement)) throw new Error("Branch row not rendered");
    const branchValue = branchRow.querySelector("span:last-child");
    if (!(branchValue instanceof HTMLSpanElement)) throw new Error("Branch value not rendered");
    expect(branchValue).toHaveClass("text-right");
    expect(within(dialog).queryByText("SS:")).not.toBeInTheDocument();
    expect(within(dialog).queryByText("EC:")).not.toBeInTheDocument();
    expect(within(dialog).queryByText("Application Date:")).not.toBeInTheDocument();
    expect(printButton).toHaveClass("hidden", "sm:inline-flex");

    const reportDetails = within(dialog).getByRole("heading", { name: "Report Details" }).parentElement;
    if (!(reportDetails instanceof HTMLElement)) throw new Error("Report Details section not rendered");
    const loanDetailsGrid = container.querySelector(".sss-loan-report-details");
    if (!(loanDetailsGrid instanceof HTMLElement)) throw new Error("Loan details grid not rendered");
    expect(loanDetailsGrid).toHaveClass("lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]");
    expect(reportDetails.querySelector("div.grid")).toHaveClass("sm:grid-cols-1");
    const amountDueRow = within(reportDetails).getByText("Amount Due:").parentElement;
    if (!(amountDueRow instanceof HTMLElement)) throw new Error("Amount Due row not rendered");
    expect(amountDueRow).toHaveClass("sm:row-start-3", "sm:col-start-1", "sss-loan-report-amount-due");
    expect(amountDueRow.querySelector("span:last-child")).toHaveClass("text-left", "font-bold", "tabular-nums");

    const table = container.querySelector(".sss-loan-payment-report-table table");
    if (!(table instanceof HTMLTableElement)) throw new Error("Loan report table not rendered");
    expect(Array.from(table.querySelectorAll("thead th")).map((cell) => cell.textContent?.trim())).toEqual([
      "SSS Number", "Name", "Loan Type", "Loan Account Number", "Date", "Total",
    ]);
    const firstRow = table.querySelector("tbody tr");
    if (!(firstRow instanceof HTMLTableRowElement)) throw new Error("Loan report row not rendered");
    expect(Array.from(firstRow.cells).slice(0, 5).map((cell) => cell.textContent?.trim())).toEqual([
      "9876543210", "Ada Employee", "S", "LN-100", "01/15/2025",
    ]);
    expect(table).toHaveTextContent("LN-100");
    expect(table).toHaveTextContent("01/15/2025");
    expect(table).toHaveTextContent("S");
    expect(table).not.toHaveTextContent("Salary Loan (S)");
    expect(table).not.toHaveTextContent("Loan Amount Due");

    const mobileList = within(dialog).getByRole("list", { name: "SSS loan report entries" });
    expect(mobileList).toHaveTextContent("Ada Employee");
    expect(mobileList).toHaveTextContent("9876543210");
    expect(mobileList).toHaveTextContent("Loan Type: S");
    expect(mobileList).toHaveTextContent("Loan Account Number: LN-100");
    expect(mobileList).toHaveTextContent("Date: 01/15/2025");
    expect(mobileList).toHaveTextContent("210.00");
    expect(mobileList).not.toHaveTextContent("Loan Amount Due");
    expect(mobileList.closest(".sss-loan-payment-report-table")).not.toHaveClass("hidden", "sm:block");
    expect(container.querySelector(".sss-loan-report-table table")).toHaveClass("hidden", "sm:table");
  });

  it("renders draft rows that carry no entry id without key warnings", () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const draftReport = {
      ...report,
      kind: "CONTRIBUTION" as const,
      entries: report.entries.map((entry) => ({ ...entry, id: undefined })) as unknown as Report["entries"],
    };
    const { container } = render(<ReportSavedView report={draftReport} />);
    const rows = Array.from(container.querySelectorAll(".sss-contribution-saved-table tbody tr"));

    expect(rows.length).toBeGreaterThan(0);
    const keyWarnings = consoleError.mock.calls.filter((args) =>
      args.some((arg) => typeof arg === "string" && arg.includes("unique \"key\"")),
    );
    expect(keyWarnings).toHaveLength(0);
  });
});

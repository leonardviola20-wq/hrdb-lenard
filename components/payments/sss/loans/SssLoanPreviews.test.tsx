import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import HistoricalSssLoanReportDialog from "./SssHistoricalLoanReportDialog";
import SssCurrentLoanReportPreview from "./SssCurrentLoanReportPreview";
import type { HistoricalSssLoanReport } from "@/app/actions/loans";
import { LoanReportDialog } from "@/components/payments/sss/reports/dialogs/LoanDialogs";
import type { ActiveLoanReport, SssLoan } from "@/components/payments/sss/reports/shared/types";

const historicalReport: HistoricalSssLoanReport = {
  sourceSystem: "legacy",
  sourceReportId: 14,
  employerName: "Basirat OPC",
  employerAddress: "1 Main Street",
  employerSssNumber: "80-0261737-0",
  applicableMonth: 1,
  applicableYear: 2025,
  prn: "PRN-2025-01",
  amountDue: "1000",
  amountPaid: "1000",
  paymentType: "ECPay",
  payDate: "2025-01-05",
  sssBranch: "Manila",
  transactionReference: "REF-2025-01",
  createdAt: "2025-01-05T00:00:00.000Z",
  entries: [{
    id: 21,
    employeeName: "Ada Employee",
    employeeSssNumber: "9876543210",
    loanAccountNumber: "LN-100",
    loanAmountDue: "1000",
  }],
};

const importedHistoricalReport: HistoricalSssLoanReport = {
  ...historicalReport,
  sourceSystem: "imported",
};

const activeLoan: SssLoan = {
  id: 21,
  employerId: 2,
  employerName: "Basirat OPC",
  employeeId: 15,
  employeeName: "Ada Employee",
  employeeCode: "E-15",
  employeeSssNumber: "9876543210",
  employeeEmployerId: 2,
  employeeEmployerName: "Basirat OPC",
  biometricNo: "B-15",
  loanAccountNumber: "LN-100",
  transactionNumber: null,
  loanType: "S",
  loanDate: "2025-01-15",
  loanAmount: "10000",
  monthlyAmortization: "1000",
  outstandingBalance: "9000",
  monthlyPayment: "500",
  status: "ACTIVE",
  statusReason: null,
};

const activeLoanReport: ActiveLoanReport = {
  employerName: "Basirat OPC",
  loans: [activeLoan],
};

describe("SSS loan report previews", () => {
  it("uses compact report details and stacked employee rows for current loans", () => {
    const { container } = render(
      <SssCurrentLoanReportPreview
        loans={[{
          id: activeLoan.id,
          employeeName: activeLoan.employeeName,
          employeeSssNumber: activeLoan.employeeSssNumber,
          loanAccountNumber: activeLoan.loanAccountNumber,
          loanType: activeLoan.loanType,
          loanDate: activeLoan.loanDate,
          status: activeLoan.status,
          monthlyAmortization: activeLoan.monthlyAmortization,
        }]}
        employerName="Basirat OPC"
        employerSssNumber="80-0261737-0"
        employerAddress="1 Main Street"
        month={1}
        year={2025}
        onClose={() => undefined}
      />,
    );
    const dialog = screen.getByRole("dialog", { name: "SSS Loan Report Preview" });

    expect(within(dialog).getByText("80-0261737-0")).toBeInTheDocument();
    expect(within(dialog).getByText("Basirat OPC")).toBeInTheDocument();
    expect(within(dialog).getByText("1 Main Street")).toBeInTheDocument();
    expect(within(dialog).getByText("Month")).toBeInTheDocument();
    expect(within(dialog).getByText("Jan 2025")).toBeInTheDocument();
    expect(within(dialog).queryByText("SS:")).not.toBeInTheDocument();
    expect(within(dialog).queryByText("EC:")).not.toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "Print" })).toHaveClass("hidden", "sm:inline-flex");

    const mobileList = within(dialog).getByRole("list", { name: "Current SSS loan entries" });
    expect(mobileList).toHaveTextContent("Ada Employee");
    expect(mobileList).toHaveTextContent("9876543210");
    expect(mobileList).toHaveTextContent("LN-100");
    expect(container.querySelector(".sss-current-loan-report-table")).toHaveClass("hidden", "sm:block");
  });

  it("keeps historical payment details on desktop and hides them on mobile", () => {
    const { container } = render(
      <HistoricalSssLoanReportDialog report={historicalReport} onClose={() => undefined} />,
    );
    const dialog = screen.getByRole("dialog", { name: "SSS Loan Report Preview" });
    const paymentDetails = within(dialog).getByRole("heading", { name: "Payment Details" });

    expect(within(dialog).getByRole("heading", { name: "Report Details" })).toBeInTheDocument();
    expect(paymentDetails.parentElement?.parentElement).toHaveClass("hidden", "sm:block");
    expect(within(dialog).getByText("REF-2025-01")).toBeInTheDocument();
    expect(within(dialog).queryByText("SS:")).not.toBeInTheDocument();
    expect(within(dialog).queryByText("EC:")).not.toBeInTheDocument();

    const mobileList = within(dialog).getByRole("list", { name: "Historical SSS loan entries" });
    expect(mobileList).toHaveTextContent("Ada Employee");
    expect(mobileList).toHaveTextContent("9876543210");
    expect(mobileList).toHaveTextContent("LN-100");
    expect(container.querySelector(".sss-historical-loan-report-table")).toHaveClass("hidden", "sm:block");
  });

  it("uses the same details hierarchy for imported historical loan reports", () => {
    const { container } = render(
      <HistoricalSssLoanReportDialog report={importedHistoricalReport} onClose={() => undefined} />,
    );
    const dialog = screen.getByRole("dialog", { name: "SSS Loan Report Preview" });
    const paymentDetails = within(dialog).getByRole("heading", { name: "Payment Details" });

    expect(paymentDetails.parentElement?.parentElement).toHaveClass("hidden", "sm:block");
    expect(within(dialog).getByRole("list", { name: "Historical SSS loan entries" })).toHaveTextContent("LN-100");
    expect(container.querySelector(".sss-imported-loan-report-table")).toHaveClass("hidden", "sm:block");
  });

  it("uses the same report heading and mobile rows in the live loan-account report", () => {
    const { container } = render(
      <LoanReportDialog
        activeLoanReport={activeLoanReport}
        filteredLoans={[activeLoan]}
        activeLoanReportFilter="ACTIVE"
        setActiveLoanReportFilter={() => undefined}
        currentMonth={1}
        currentYear={2025}
        onClose={() => undefined}
      />,
    );
    const dialog = screen.getByRole("dialog", { name: "SSS Loan Report" });

    expect(within(dialog).getByRole("heading", { name: "Report Details" })).toBeInTheDocument();
    expect(within(dialog).queryByText("SS:")).not.toBeInTheDocument();
    expect(within(dialog).queryByText("EC:")).not.toBeInTheDocument();
    expect(within(dialog).getByRole("list", { name: "SSS loan report accounts" })).toHaveTextContent("Ada Employee");
    expect(container.querySelector(".sss-loan-account-report-table")).toHaveClass("hidden", "sm:block");
  });
});

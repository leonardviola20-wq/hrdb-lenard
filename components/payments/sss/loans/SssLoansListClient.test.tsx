import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { LoanEmployee, LoanRow } from "@/app/actions/loans";
import { DEFAULT_SSS_LOAN_LIST_RETURN_CONTEXT } from "@/lib/sssLoanEmployeeWorkflow";
import SssLoansListClient from "./SssLoansListClient";

const { router, deleteLoanMock, deleteLegacySssLoanMock } = vi.hoisted(() => ({
  router: { refresh: vi.fn(), replace: vi.fn() },
  deleteLoanMock: vi.fn(async (id: string) => ({ ok: true as const, id })),
  deleteLegacySssLoanMock: vi.fn(async (id: number) => ({ ok: true as const, id })),
}));

vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("@/app/actions/loans", () => ({
  createLoan: vi.fn(),
  updateLoan: vi.fn(),
  deleteLoan: deleteLoanMock,
  deleteLegacySssLoan: deleteLegacySssLoanMock,
}));

const employees: LoanEmployee[] = [
  { id: 1, fullName: "Ava Reyes", biometricNo: "BIO-001", sssNumber: "12-1111111-1" },
  { id: 2, fullName: "Ben Santos", biometricNo: "BIO-002", sssNumber: "12-2222222-2" },
];

const employers = [
  { id: 2, name: "Arya 1" },
  { id: 3, name: "Yasuo" },
  { id: 7, name: "Employer 7" },
];

const visibleLoanTable = () => within(screen.getByRole("table", { name: "SSS loans" }));

function loanFixture(id: string, employee: LoanEmployee, overrides: Partial<LoanRow> = {}): LoanRow {
  return {
    id,
    provider: "SSS",
    loanType: "Salary",
    loanAccountNumber: `ACC-${id}`,
    loanDate: "2026-03-01",
    terms: "",
    statusReason: "",
    totalAmount: "",
    monthlyAmortization: "1000",
    outstandingBalance: "",
    status: "ACTIVE",
    employeeName: employee.fullName,
    employeeNameMiddleInitial: employee.fullName,
    employeeSssNumber: employee.id === 1 ? "01-0100001-4" : "02-0200002-8",
    employeeBiometricNumber: employee.biometricNo,
    employeeId: employee.id,
    employeeEmployerId: employee.id === 1 ? 2 : 3,
    employerName: employee.id === 1 ? "Arya 1" : "Yasuo",
    employerSssNumber: employee.id === 1 ? "123456789" : "987654321",
    employerAddress: employee.id === 1 ? "10 Arya Street, Manila" : "20 Yasuo Road, Cebu",
    ...overrides,
  };
}

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("SssLoansListClient", () => {
  it("defaults to the route employer and hides lower-priority columns below sm", () => {
    render(
      <SssLoansListClient
        loans={[loanFixture("1", employees[0]), loanFixture("2", employees[1])]}
        employees={employees}
        employers={employers}
        employeeSetup={null}
        returnContext={DEFAULT_SSS_LOAN_LIST_RETURN_CONTEXT}
      />,
    );

    expect(screen.getByText("1 of 2 SSS loans · Arya 1")).toBeInTheDocument();
    expect(visibleLoanTable().getByText("01-0100001-4")).toBeInTheDocument();
    expect(visibleLoanTable().queryByText("02-0200002-8")).not.toBeInTheDocument();
    const table = screen.getByRole("table", { name: "SSS loans" });
    const employeeHeader = within(table).getByRole("columnheader", { name: "Employee" });
    expect(employeeHeader).toHaveAttribute("aria-sort", "ascending");
    const employerHeader = within(table).getByRole("columnheader", { name: "Employer" });
    expect(employerHeader).toHaveClass("hidden", "sm:block");
    expect(within(table).queryByRole("columnheader", { name: "Action" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Actions for Ava Reyes loan" })).not.toBeInTheDocument();
    expect(table.parentElement).toHaveClass("sss-employee-loan-list-table");
    expect(table).toHaveStyle({ minWidth: "1200px" });
    const avaRow = screen.getByRole("row", { name: /view sss loan details for Ava Reyes/i });
    expect(within(avaRow).getByRole("cell", { name: /Arya 1/ })).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Filter by employer" })).toHaveValue("2");

    expect(within(table).getByRole("columnheader", { name: "Loan Type" })).not.toHaveClass("hidden");
    expect(within(table).queryByRole("columnheader", { name: "Account No." })).not.toBeInTheDocument();
    expect(within(table).getByRole("columnheader", { name: "Date Started" })).toHaveClass("hidden", "sm:block");
    expect(within(table).getByRole("columnheader", { name: "Per Cut-Off" })).toHaveClass("hidden", "sm:block");
    expect(screen.getByRole("combobox", { name: "Filter by Month" })).toHaveValue("ALL");
    expect(screen.getByRole("combobox", { name: "Filter by Year" })).toHaveValue("ALL");
    const loanCells = within(avaRow).getAllByRole("cell");
    expect(within(table).getByRole("columnheader", { name: "Start of Payment" })).toHaveClass("hidden", "sm:block");
    expect(loanCells[1]).toHaveTextContent("Arya 1");
    expect(loanCells[1]).toHaveTextContent("Active");
    expect(loanCells[2]).toHaveTextContent("Salary");
    expect(loanCells[2]).toHaveTextContent("ACC-1");
    expect(loanCells[1]).toHaveClass("hidden", "sm:block");
    expect(loanCells[3]).toHaveClass("hidden", "sm:block");
    expect(loanCells[4]).toHaveClass("hidden", "sm:block");
    expect(within(loanCells[2]).getByText("ACC-1")).toHaveClass("break-all", "sm:break-normal");
    expect(loanCells[3]).toHaveTextContent("2026-03-01");
    expect(loanCells[4]).toHaveTextContent("2026-05-01");
    expect(within(table).getByRole("columnheader", { name: "Monthly" })).not.toHaveClass("hidden");
    expect(loanCells[5]).toHaveTextContent("₱1,000.00");
    expect(loanCells[6]).toHaveTextContent("₱500.00");
    expect(within(avaRow).getByText("Loan List")).toBeInTheDocument();
    const breadcrumb = screen.getByRole("navigation", { name: "Breadcrumb" });
    expect(within(breadcrumb).getByRole("link", { name: "Payments" })).toHaveAttribute("href", "/payments");
    expect(within(breadcrumb).getByRole("link", { name: "Employer" })).toHaveAttribute(
      "href",
      "/payments?employerId=2",
    );
    expect(within(breadcrumb).getByRole("link", { name: "SSS" })).toHaveAttribute(
      "href",
      "/payments/sss?employerId=2&kind=LOAN",
    );
    expect(within(breadcrumb).getByRole("link", { name: "Loan" })).toHaveAttribute(
      "href",
      "/payments/sss?employerId=2&kind=LOAN",
    );
    expect(within(breadcrumb).getByText("Loan List")).toHaveAttribute("aria-current", "page");
    expect(screen.queryByRole("link", { name: "Back to Loans" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "New" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Add Employee & Loan" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Previous Preview" })).not.toBeInTheDocument();
  });

  it("returns the SSS breadcrumb to the source Contribution tab", () => {
    render(
      <SssLoansListClient
        loans={[]}
        employees={employees}
        employers={employers}
        employeeSetup={null}
        returnContext={{ employerId: "7", kind: "CONTRIBUTION" }}
      />,
    );

    const breadcrumb = screen.getByRole("navigation", { name: "Breadcrumb" });
    expect(within(breadcrumb).getByRole("link", { name: "SSS" })).toHaveAttribute(
      "href",
      "/payments/sss?employerId=7&kind=CONTRIBUTION",
    );
    expect(within(breadcrumb).getByRole("link", { name: "Loan" })).toHaveAttribute(
      "href",
      "/payments/sss?employerId=7&kind=LOAN",
    );
  });

  it("toggles the mobile filter popover without clearing filter selections", () => {
    render(
      <SssLoansListClient
        loans={[loanFixture("1", employees[0]), loanFixture("2", employees[1])]}
        employees={employees}
        employers={employers}
        employeeSetup={null}
        returnContext={DEFAULT_SSS_LOAN_LIST_RETURN_CONTEXT}
      />,
    );

    const filterButton = screen.getByRole("button", { name: "Show loan filters" });
    expect(filterButton).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(filterButton);
    expect(filterButton).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("region", { name: "Loan filters" })).toBeInTheDocument();

    fireEvent.change(screen.getByRole("searchbox", { name: "Search SSS loans" }), {
      target: { value: "Ava" },
    });
    fireEvent.change(screen.getByRole("combobox", { name: "Filter by employer" }), {
      target: { value: "3" },
    });
    fireEvent.change(screen.getByRole("combobox", { name: "Filter by loan status" }), {
      target: { value: "INACTIVE" },
    });
    fireEvent.keyDown(document, { key: "Escape" });

    expect(filterButton).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(filterButton);
    expect(screen.getByRole("searchbox", { name: "Search SSS loans" })).toHaveValue("Ava");
    expect(screen.getByRole("combobox", { name: "Filter by employer" })).toHaveValue("3");
    expect(screen.getByRole("combobox", { name: "Filter by loan status" })).toHaveValue("INACTIVE");
  });

  it("filters loans by employee, SSS number, loan type, or account number", () => {
    render(
      <SssLoansListClient
        loans={[loanFixture("1", employees[0]), loanFixture("2", employees[1])]}
        employees={employees}
        employers={employers}
        employeeSetup={null}
        returnContext={{ employerId: "3", kind: "LOAN" }}
      />,
    );

    fireEvent.change(screen.getByRole("searchbox", { name: "Search SSS loans" }), {
      target: { value: "ACC-2" },
    });

    expect(screen.getByText("1 of 2 SSS loans · Yasuo")).toBeInTheDocument();
    expect(visibleLoanTable().getByText("02-0200002-8")).toBeInTheDocument();
    expect(visibleLoanTable().queryByText("01-0100001-4")).not.toBeInTheDocument();
  });

  it("filters by employer and updates breadcrumb return destinations", () => {
    render(
      <SssLoansListClient
        loans={[loanFixture("1", employees[0]), loanFixture("2", employees[1])]}
        employees={employees}
        employers={employers}
        employeeSetup={null}
        returnContext={DEFAULT_SSS_LOAN_LIST_RETURN_CONTEXT}
      />,
    );

    fireEvent.change(screen.getByRole("combobox", { name: "Filter by employer" }), {
      target: { value: "3" },
    });

    expect(screen.getByText("1 of 2 SSS loans · Yasuo")).toBeInTheDocument();
    expect(visibleLoanTable().getByText("02-0200002-8")).toBeInTheDocument();
    expect(visibleLoanTable().queryByText("01-0100001-4")).not.toBeInTheDocument();
    const breadcrumb = screen.getByRole("navigation", { name: "Breadcrumb" });
    expect(within(breadcrumb).getByRole("link", { name: "Employer" })).toHaveAttribute(
      "href",
      "/payments?employerId=3",
    );
    expect(within(breadcrumb).getByRole("link", { name: "SSS" })).toHaveAttribute(
      "href",
      "/payments/sss?employerId=3&kind=LOAN",
    );

    fireEvent.change(screen.getByRole("combobox", { name: "Filter by employer" }), {
      target: { value: "" },
    });
    expect(screen.getByText("2 SSS loans · all employers")).toBeInTheDocument();
    expect(visibleLoanTable().getByText("01-0100001-4")).toBeInTheDocument();
    expect(visibleLoanTable().getByText("02-0200002-8")).toBeInTheDocument();
  });

  it("filters by status and totals monthly amortization and distinct employees", () => {
    render(
      <SssLoansListClient
        loans={[
          loanFixture("1", employees[0], { monthlyAmortization: "100.10" }),
          loanFixture("2", employees[0], { monthlyAmortization: "200.20" }),
          loanFixture("3", employees[1], { monthlyAmortization: "50.05", status: "INACTIVE" }),
        ]}
        employees={employees}
        employers={employers}
        employeeSetup={null}
        returnContext={DEFAULT_SSS_LOAN_LIST_RETURN_CONTEXT}
      />,
    );

    fireEvent.change(screen.getByRole("combobox", { name: "Filter by employer" }), {
      target: { value: "" },
    });
    fireEvent.change(screen.getByRole("combobox", { name: "Filter by loan status" }), {
      target: { value: "ACTIVE" },
    });

    expect(screen.getByText("2 of 3 SSS loans · all employers")).toBeInTheDocument();
    expect(screen.getByText(/Employees: 1/)).toBeInTheDocument();
    expect(screen.getByText(/Number of Loans: 2/)).toBeInTheDocument();
    expect(screen.getByText("Total: ₱300.30")).toBeInTheDocument();
    expect(screen.getByText("Total: ₱300.30").closest('[role="cell"]'))
      .toHaveClass("col-span-1", "sm:col-span-2", "text-right");
    expect(visibleLoanTable().queryByText("02-0200002-8")).not.toBeInTheDocument();

    fireEvent.change(screen.getByRole("combobox", { name: "Filter by loan status" }), {
      target: { value: "INACTIVE" },
    });

    expect(screen.getByText(/Employees: 1/)).toBeInTheDocument();
    expect(screen.getByText(/Number of Loans: 1/)).toBeInTheDocument();
    expect(screen.getByText("Total: ₱50.05")).toBeInTheDocument();
    expect(visibleLoanTable().getByText("02-0200002-8")).toBeInTheDocument();
  });

  it("keeps a zero-total footer and sorts by Start of Payment with undated loans last", () => {
    render(
      <SssLoansListClient
        loans={[
          loanFixture("1", employees[0], { loanDate: "2026-01-01", loanType: "Emergency" }),
          loanFixture("2", employees[0], { loanDate: "2026-04-01" }),
          loanFixture("3", employees[0], { loanDate: null }),
        ]}
        employees={employees}
        employers={employers}
        employeeSetup={null}
        returnContext={DEFAULT_SSS_LOAN_LIST_RETURN_CONTEXT}
      />,
    );

    const startOfPaymentHeader = screen.getByRole("columnheader", { name: "Start of Payment" });
    const undatedLoanRow = screen.getByRole("row", { name: /account ACC-3/i });
    expect(within(undatedLoanRow).getAllByRole("cell")[3]).toHaveTextContent("—");
    expect(startOfPaymentHeader).not.toHaveAttribute("aria-sort");
    const rowAccounts = () => screen.getAllByRole("row")
      .filter((row) => row.getAttribute("aria-label")?.startsWith("View SSS loan details"))
      .map((row) => within(row).getByText(/^ACC-/).textContent);

    fireEvent.click(screen.getByRole("button", { name: "Sort by Start of Payment; newest first" }));
    expect(startOfPaymentHeader).toHaveAttribute("aria-sort", "descending");
    expect(rowAccounts()).toEqual(["ACC-1", "ACC-2", "ACC-3"]);
    fireEvent.click(screen.getByRole("button", { name: "Sort by Start of Payment; currently newest first" }));
    expect(startOfPaymentHeader).toHaveAttribute("aria-sort", "ascending");
    expect(rowAccounts()).toEqual(["ACC-2", "ACC-1", "ACC-3"]);

    fireEvent.change(screen.getByRole("searchbox", { name: "Search SSS loans" }), {
      target: { value: "no matching loan" },
    });

    expect(visibleLoanTable().getByText("No SSS loans match your selected filters.")).toBeInTheDocument();
    expect(screen.getByText(/Employees: 0/)).toBeInTheDocument();
    expect(screen.getByText(/Number of Loans: 0/)).toBeInTheDocument();
    expect(screen.getByText("Total: ₱0.00")).toBeInTheDocument();
  });

  it("prints the currently filtered SSS loan list", () => {
    const print = vi.spyOn(window, "print").mockImplementation(() => undefined);
    render(
      <SssLoansListClient
        loans={[
          loanFixture("1", employees[0]),
          loanFixture("2", employees[1], { status: "INACTIVE" }),
        ]}
        employees={employees}
        employers={employers}
        employeeSetup={null}
        returnContext={{ employerId: "", kind: "LOAN" }}
      />,
    );

    fireEvent.change(screen.getByRole("combobox", { name: "Filter by loan status" }), {
      target: { value: "ACTIVE" },
    });
    expect(screen.getByRole("row", { name: /account ACC-1/i })).toBeInTheDocument();
    expect(screen.queryByRole("row", { name: /account ACC-2/i })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Print current SSS loans list" }));

    expect(print).toHaveBeenCalledOnce();
    expect(screen.getByRole("row", { name: /account ACC-1/i })).toBeInTheDocument();
    expect(screen.queryByRole("row", { name: /account ACC-2/i })).not.toBeInTheDocument();
  });

  it("renders grouped print sections with full names, calculated dates, and totals", () => {
    const { container } = render(
      <SssLoansListClient
        loans={[
          loanFixture("1", employees[0], {
            employeeName: "Reyes, Ava Maria",
            loanDate: "2026-03-01",
            monthlyAmortization: "1000",
            statusReason: "This note should not print",
          }),
          loanFixture("2", employees[1], {
            employeeName: "Santos, Ben Mateo",
            loanType: "Emergency",
            loanDate: "2026-02-01",
            monthlyAmortization: "2000",
          }),
        ]}
        employees={employees}
        employers={employers}
        employeeSetup={null}
        returnContext={{ employerId: "", kind: "LOAN" }}
        currentMonthIndex={2026 * 12 + 11}
      />,
    );

    const preview = container.querySelector(".sss-employee-loans-print-report");
    expect(preview).toHaveTextContent("ARYA 1");
    expect(preview).toHaveTextContent("10 Arya Street, Manila");
    expect(preview?.querySelector(".sss-employee-loans-print-employer-header h2"))
      .toHaveTextContent("ARYA 1 - 123456789");
    expect(preview?.querySelector("tbody tr td:nth-child(9)")).toBeEmptyDOMElement();
    expect(preview).not.toHaveTextContent("This note should not print");
    expect(preview).not.toHaveTextContent("Employer SSS Number");
    expect(preview).toHaveTextContent("Applicable Month: ALL DATES");
    expect(preview?.querySelector(".sss-employee-loans-print-applicable-month")?.tagName)
      .toBe("STRONG");
    expect(preview).toHaveTextContent("Reyes, Ava Maria");
    expect(preview).toHaveTextContent("S");
    expect(preview).toHaveTextContent("05/01/2026");
    expect(preview).toHaveTextContent("05/01/2028");
    expect(preview).toHaveTextContent("Santos, Ben Mateo");
    expect(preview).toHaveTextContent("R");
    expect(preview).toHaveTextContent("08/01/2026");
    expect(preview).toHaveTextContent("08/01/2028");
    expect(preview?.querySelectorAll(".sss-employee-loans-print-employer-section")).toHaveLength(2);
    expect(preview).toHaveTextContent("Employee Number: 2");
    expect(preview).toHaveTextContent("Amount Due Total: ₱3,000.00");
    expect(preview).not.toHaveTextContent("Per Cut-Off Total");
    expect(screen.getByText("2 SSS loans · all employers")).toHaveClass("print:hidden");
  });

  it("uses an inclusive Start of Payment cutoff and defaults to Active status", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-05-20T04:00:00.000Z"));
    const { container } = render(
      <SssLoansListClient
        loans={[
          loanFixture("1", employees[0], { loanDate: "2026-03-01" }),
          loanFixture("2", employees[0], { loanDate: "2026-04-01" }),
          loanFixture("3", employees[0], { loanDate: "2025-04-01" }),
          loanFixture("4", employees[0], { loanDate: "2025-03-01", status: "INACTIVE" }),
        ]}
        employees={employees}
        employers={employers}
        employeeSetup={null}
        returnContext={DEFAULT_SSS_LOAN_LIST_RETURN_CONTEXT}
        currentMonthIndex={2026 * 12 + 4}
        initialMonthFilter={5}
        initialYearFilter={2026}
        initialStatusFilter="ACTIVE"
      />,
    );

    expect(screen.getByRole("row", { name: /account ACC-1/i })).toBeInTheDocument();
    expect(screen.getByRole("row", { name: /account ACC-3/i })).toBeInTheDocument();
    expect(screen.queryByRole("row", { name: /account ACC-2/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("row", { name: /account ACC-4/i })).not.toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Filter by Month" })).toHaveValue("5");
    expect(screen.getByRole("combobox", { name: "Filter by Year" })).toHaveValue("2026");
    expect(screen.getByRole("combobox", { name: "Filter by loan status" })).toHaveValue("ACTIVE");
    expect(screen.getByText("2 of 4 SSS loans · Arya 1")).toBeInTheDocument();
    expect(container.querySelector(".sss-employee-loans-print-report"))
      .toHaveTextContent("Applicable Month: MAY 2026");

    fireEvent.change(screen.getByRole("combobox", { name: "Filter by Month" }), {
      target: { value: "6" },
    });
    expect(screen.getByRole("row", { name: /account ACC-1/i })).toBeInTheDocument();
    expect(screen.getByRole("row", { name: /account ACC-2/i })).toBeInTheDocument();
    expect(screen.getByRole("row", { name: /account ACC-3/i })).toBeInTheDocument();
    expect(router.replace).toHaveBeenLastCalledWith(
      expect.stringContaining("startMonth=6&startYear=2026&status=active"),
      { scroll: false },
    );

    fireEvent.change(screen.getByRole("combobox", { name: "Filter by Year" }), {
      target: { value: "2025" },
    });
    expect(screen.queryByRole("row", { name: /account ACC-1/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("row", { name: /account ACC-2/i })).not.toBeInTheDocument();
    expect(screen.getByRole("row", { name: /account ACC-3/i })).toBeInTheDocument();
    expect(router.replace).toHaveBeenLastCalledWith(
      expect.stringContaining("startMonth=6&startYear=2025&status=active"),
      { scroll: false },
    );

    fireEvent.change(screen.getByRole("combobox", { name: "Filter by Month" }), {
      target: { value: "ALL" },
    });
    fireEvent.change(screen.getByRole("combobox", { name: "Filter by Year" }), {
      target: { value: "ALL" },
    });
    expect(screen.getByRole("row", { name: /account ACC-1/i })).toBeInTheDocument();
    expect(screen.getByRole("row", { name: /account ACC-2/i })).toBeInTheDocument();
    expect(screen.getByRole("row", { name: /account ACC-3/i })).toBeInTheDocument();
    expect(screen.queryByRole("row", { name: /account ACC-4/i })).not.toBeInTheDocument();
    expect(screen.getByText("3 of 4 SSS loans · Arya 1")).toBeInTheDocument();

    fireEvent.change(screen.getByRole("combobox", { name: "Filter by loan status" }), {
      target: { value: "ALL" },
    });
    expect(screen.getByRole("row", { name: /account ACC-4/i })).toBeInTheDocument();
    expect(screen.getByText("4 of 4 SSS loans · Arya 1")).toBeInTheDocument();
    expect(router.replace).toHaveBeenLastCalledWith(
      expect.stringContaining("status=all"),
      { scroll: false },
    );
  });

  it("sorts by employee and loan type in both directions", () => {
    render(
      <SssLoansListClient
        loans={[
          loanFixture("1", employees[1], { loanType: "Emergency" }),
          loanFixture("2", employees[0], { loanType: "Salary" }),
          loanFixture("3", employees[1], {
            employeeName: "Sora Kim",
            employeeNameMiddleInitial: "Sora Kim",
            employeeId: 3,
            employeeEmployerId: 3,
            loanType: "Calamity",
          }),
        ]}
        employees={employees}
        employers={employers}
        employeeSetup={null}
        returnContext={{ employerId: "", kind: "LOAN" }}
      />,
    );

    const employeeNames = () => screen.getAllByRole("row")
      .filter((row) => row.getAttribute("aria-label")?.startsWith("View SSS loan details"))
      .map((row) => row.getAttribute("aria-label")?.replace(/^View SSS loan details for (.*), account .*$/, "$1"));

    const employeeHeader = screen.getByRole("columnheader", { name: "Employee" });
    expect(employeeHeader).toHaveAttribute("aria-sort", "ascending");
    expect(employeeNames()).toEqual(["Ava Reyes", "Ben Santos", "Sora Kim"]);
    fireEvent.click(screen.getByRole("button", { name: "Sort by employee name; currently A to Z" }));
    expect(employeeHeader).toHaveAttribute("aria-sort", "descending");
    expect(employeeNames()).toEqual(["Sora Kim", "Ben Santos", "Ava Reyes"]);
    fireEvent.click(screen.getByRole("button", { name: "Sort by employee name; currently Z to A" }));
    expect(employeeHeader).toHaveAttribute("aria-sort", "ascending");
    expect(employeeNames()).toEqual(["Ava Reyes", "Ben Santos", "Sora Kim"]);

    const loanTypeHeader = screen.getByRole("columnheader", { name: "Loan Type" });
    fireEvent.click(screen.getByRole("button", { name: "Sort by loan type A to Z" }));
    expect(loanTypeHeader).toHaveAttribute("aria-sort", "ascending");
    expect(employeeNames()).toEqual(["Sora Kim", "Ben Santos", "Ava Reyes"]);
    fireEvent.click(screen.getByRole("button", { name: "Sort by loan type; currently A to Z" }));
    expect(loanTypeHeader).toHaveAttribute("aria-sort", "descending");
    expect(employeeNames()).toEqual(["Ava Reyes", "Ben Santos", "Sora Kim"]);
  });

  it("opens the SSS loan entry dialog from New", () => {
    render(
      <SssLoansListClient
        loans={[]}
        employees={employees}
        employers={employers}
        employeeSetup={null}
        returnContext={DEFAULT_SSS_LOAN_LIST_RETURN_CONTEXT}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "New" }));

    const dialog = screen.getByRole("dialog", { name: "Add SSS Loan" });
    expect(within(dialog).getByLabelText(/Employee/)).toBeInTheDocument();
    expect(within(dialog).getByRole("option", { name: "Ava Reyes" })).toBeInTheDocument();
    expect(within(dialog).getByLabelText("Loan Account Number *")).toBeInTheDocument();

    fireEvent.click(within(dialog).getByRole("button", { name: "Close loan dialog" }));
    expect(screen.queryByRole("dialog", { name: "Add SSS Loan" })).not.toBeInTheDocument();
  });

  it("opens a loan details dialog when a loan row is clicked", () => {
    render(
      <SssLoansListClient
        loans={[loanFixture("1", employees[0], { status: "INACTIVE", statusReason: "Fully Paid" })]}
        employees={employees}
        employers={employers}
        employeeSetup={null}
        returnContext={DEFAULT_SSS_LOAN_LIST_RETURN_CONTEXT}
      />,
    );

    fireEvent.click(screen.getByRole("row", { name: /view sss loan details for Ava Reyes/i }));

    const dialog = screen.getByRole("dialog", { name: "SSS Loan Details" });
    const headerValues = Array.from(dialog.querySelectorAll("header dd"));
    expect(headerValues.map((value) => value.textContent?.trim())).toEqual([
      "01-0100001-4",
      "Ava Reyes",
      "Arya 1 - Inactive",
    ]);
    expect(headerValues[0]).toHaveClass("text-xl");
    expect(within(dialog).queryByText("SSS Employee Number:", { exact: false })).not.toBeInTheDocument();
    expect(within(dialog).queryByText("Name:", { exact: false })).not.toBeInTheDocument();
    expect(within(dialog).queryByText("Employer:", { exact: false })).not.toBeInTheDocument();
    expect(within(dialog).queryByRole("heading", { name: "Employee & Account" })).not.toBeInTheDocument();
    const detailLabels = Array.from(dialog.querySelectorAll("h3"))
      .flatMap((heading) => {
        const card = heading.parentElement;
        return card
          ? Array.from(card.querySelectorAll("dt")).map((label) => label.textContent?.trim())
          : [];
      });
    expect(detailLabels).toEqual([
      "Account Source",
      "Loan Type",
      "Loan Account Number",
      "Loan Date",
      "Start of Payment",
      "Loan Status",
      "Reason",
      "Loan Amount",
      "Monthly Amortization",
      "Per Cut-Off",
      "Outstanding Balance",
    ]);
    expect(within(dialog).getByText("Fully Paid")).toBeInTheDocument();
    expect(within(dialog).getByText("Inactive", { exact: true })).not.toHaveClass("rounded-full");
    expect(within(dialog).getByRole("heading", { name: "Loan Amounts" })).toBeInTheDocument();
    expect(within(dialog).getByText("Start of Payment")).toBeInTheDocument();
    expect(within(dialog).getByText("May 01, 2026")).toBeInTheDocument();
    expect(within(dialog).getByText("Per Cut-Off")).toBeInTheDocument();
    expect(within(dialog).getByText("₱500.00")).toBeInTheDocument();
  });

  it("opens only the Edit Loan dialog when Update is selected from loan details", () => {
    render(
      <SssLoansListClient
        loans={[loanFixture("1", employees[0])]}
        employees={employees}
        employers={employers}
        employeeSetup={null}
        returnContext={DEFAULT_SSS_LOAN_LIST_RETURN_CONTEXT}
      />,
    );

    fireEvent.click(screen.getByRole("row", { name: /view sss loan details for Ava Reyes/i }));
    fireEvent.click(screen.getByRole("button", { name: "Update" }));

    expect(screen.getByRole("dialog", { name: "Edit Loan" })).toBeInTheDocument();
    expect(screen.queryByRole("dialog", { name: "SSS Loan Details" })).not.toBeInTheDocument();
  });

  it("removes the Action column and opens delete confirmation from SSS Loan Details", () => {
    render(
      <SssLoansListClient
        loans={[loanFixture("1", employees[0])]}
        employees={employees}
        employers={employers}
        employeeSetup={null}
        returnContext={DEFAULT_SSS_LOAN_LIST_RETURN_CONTEXT}
      />,
    );

    const table = screen.getByRole("table", { name: "SSS loans" });
    expect(within(table).queryByRole("columnheader", { name: "Action" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Actions for Ava Reyes loan" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("row", { name: /view sss loan details for Ava Reyes/i }));

    const detailsDialog = screen.getByRole("dialog", { name: "SSS Loan Details" });
    expect(Array.from(detailsDialog.querySelectorAll("footer button"), (button) => button.textContent?.trim()))
      .toEqual(["Delete", "Update", "Close"]);
    fireEvent.click(within(detailsDialog).getByRole("button", { name: "Delete" }));

    expect(screen.queryByRole("dialog", { name: "SSS Loan Details" })).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Delete Loan" })).toBeInTheDocument();
    expect(screen.getByText(/Recorded payments on this loan are removed as well/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("heading", { name: "Delete Loan" })).not.toBeInTheDocument();
  });

  it("labels legacy accounts, hides Update, and deletes through the legacy action", async () => {
    render(
      <SssLoansListClient
        loans={[loanFixture("legacy-sss-66", employees[0], {
          id: "legacy-sss-66",
          source: "LEGACY_SSS_LOAN",
          legacySssLoanId: 66,
          loanAccountNumber: "SL202609213517522",
        })]}
        employees={employees}
        employers={employers}
        employeeSetup={null}
        returnContext={DEFAULT_SSS_LOAN_LIST_RETURN_CONTEXT}
      />,
    );

    const loanRow = screen.getByRole("row", { name: /account SL202609213517522/i });
    expect(within(loanRow).getByText("Legacy SSS Loan")).toBeInTheDocument();
    fireEvent.click(loanRow);

    const detailsDialog = screen.getByRole("dialog", { name: "SSS Loan Details" });
    expect(within(detailsDialog).getByText("Legacy SSS Loan")).toBeInTheDocument();
    expect(within(detailsDialog).queryByRole("button", { name: "Update" })).not.toBeInTheDocument();
    fireEvent.click(within(detailsDialog).getByRole("button", { name: "Delete" }));

    expect(screen.getByText(/Existing report rows retain their saved account-number snapshots/))
      .toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    await waitFor(() => expect(deleteLegacySssLoanMock).toHaveBeenCalledWith(66));
    expect(deleteLoanMock).not.toHaveBeenCalled();
    expect(router.refresh).toHaveBeenCalled();
  });

  it("opens the loan step for the employee returned from employee creation", () => {
    render(
      <SssLoansListClient
        loans={[]}
        employees={employees}
        employers={employers}
        employeeSetup={{ kind: "ready", employeeId: 2 }}
        returnContext={DEFAULT_SSS_LOAN_LIST_RETURN_CONTEXT}
      />,
    );

    expect(screen.getByRole("dialog", { name: "Add SSS Loan" })).toBeInTheDocument();
    expect(screen.getByLabelText("SSS Number")).toHaveTextContent("12-2222222-2");
    expect(router.replace).toHaveBeenCalledWith(
      "/payments/sss/loans/list?employerId=2&kind=LOAN",
      { scroll: false },
    );
  });

  it("explains when a returned employee is not eligible for an SSS loan", () => {
    render(
      <SssLoansListClient
        loans={[]}
        employees={employees}
        employers={employers}
        employeeSetup={{ kind: "unavailable" }}
        returnContext={DEFAULT_SSS_LOAN_LIST_RETURN_CONTEXT}
      />,
    );

    expect(screen.getByRole("alert")).toHaveTextContent("active employee with a Biometric Number");
    expect(router.replace).toHaveBeenCalledWith(
      "/payments/sss/loans/list?employerId=2&kind=LOAN",
      { scroll: false },
    );
  });
});

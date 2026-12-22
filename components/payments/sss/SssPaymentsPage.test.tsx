import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import SssPaymentsPage from "./SssPaymentsPage";

const { navigation, paymentsData, paymentActions, draftActions } = vi.hoisted(() => ({
  navigation: { push: vi.fn(), replace: vi.fn(), search: "employerId=2&kind=LOAN" },
  paymentActions: { setViewReport: vi.fn() },
  draftActions: { openDraftInEditor: vi.fn().mockResolvedValue("/payments/sss/loans/new?draftId=11") },
  paymentsData: {
    rows: [] as unknown[],
    employer: {
      id: 2,
      name: "Basirat OPC",
      shortAddress: null,
      longAddress: null,
      sss: null,
    },
    refresh: vi.fn(),
    loading: false,
    canEditPayments: false,
    error: "",
    employerError: "",
    employers: [] as unknown[],
    reportDrafts: [] as unknown[],
    removeDraft: vi.fn(),
    setError: vi.fn(),
  },
}));

vi.mock("next/navigation", () => ({
  useRouter: () => navigation,
  useSearchParams: () => new URLSearchParams(navigation.search),
}));
vi.mock("./useSssPaymentsData", () => ({
  useSssPaymentsData: () => paymentsData,
}));
vi.mock("./useSssPaymentsActions", () => ({
  useSssPaymentsActions: () => ({
    actionError: "",
    setViewReport: paymentActions.setViewReport,
    setDeleteTarget: vi.fn(),
    openEditReport: vi.fn(),
    setNotice: vi.fn(),
  }),
}));
vi.mock("./SssPaymentsDialogs", () => ({ SssPaymentsDialogs: () => null }));
vi.mock("@/components/payments/sss/reports/routines/reportCrud", () => ({
  deleteReportDraft: vi.fn(),
  openDraftInEditor: draftActions.openDraftInEditor,
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  paymentsData.rows = [];
  paymentsData.reportDrafts = [];
  paymentsData.canEditPayments = false;
  navigation.search = "employerId=2&kind=LOAN";
});

describe("SssPaymentsPage", () => {
  it("links from the SSS Loan payments toolbar to the all-employer loan list", () => {
    paymentsData.canEditPayments = true;
    navigation.search = "employerId=2&kind=LOAN";
    render(<SssPaymentsPage initialEmployerId="2" />);

    const link = screen.getByRole("link", { name: "Loans" });
    expect(link).toHaveAttribute("href", "/payments/sss/loans/list?employerId=2&kind=LOAN");
    expect(screen.getByLabelText("Applicable year").closest(".benefit-report-toolbar")).toContainElement(link);
  });

  it("hides the Loans link from non-admin users", () => {
    navigation.search = "employerId=2&kind=LOAN";
    render(<SssPaymentsPage initialEmployerId="2" />);

    expect(screen.queryByRole("link", { name: "Loans" })).not.toBeInTheDocument();
  });

  it("omits the Loans link from the Contribution payments tab", () => {
    navigation.search = "employerId=2&kind=CONTRIBUTION";
    render(<SssPaymentsPage initialEmployerId="2" />);

    expect(screen.queryByRole("link", { name: "Loans" })).not.toBeInTheDocument();
  });

  it("shows the SSS contribution table on the Contribution payments tab", () => {
    navigation.search = "employerId=2&kind=CONTRIBUTION";
    render(<SssPaymentsPage initialEmployerId="2" />);

    const toolbar = screen.getByLabelText("Applicable year").closest(".benefit-report-toolbar");
    const yearFilter = screen.getByLabelText("Applicable year");
    const tableButton = screen.getByRole("button", { name: "Table" });
    expect(toolbar).toContainElement(tableButton);
    expect(yearFilter.nextElementSibling).toBe(tableButton);
    expect(tableButton).not.toHaveClass("ml-auto");
    fireEvent.click(tableButton);

    expect(screen.getByRole("dialog", { name: "SSS Contribution Table" })).toBeInTheDocument();
  });

  it("places the Loans link after the year filter and styles it like Table", () => {
    paymentsData.canEditPayments = true;
    navigation.search = "employerId=2&kind=LOAN";
    render(<SssPaymentsPage initialEmployerId="2" />);

    const yearFilter = screen.getByLabelText("Applicable year");
    const loansLink = screen.getByRole("link", { name: "Loans" });
    const countLine = screen.getByText("Loan payments · 0 records");
    expect(yearFilter.compareDocumentPosition(loansLink) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(yearFilter.nextElementSibling).toBe(loansLink);
    expect(loansLink).toHaveClass("text-blue-800");
    expect(loansLink).not.toHaveClass("ml-auto");
    expect(countLine).toHaveClass("ml-auto", "text-right");
  });

  it("aligns the Contribution payments record count to the toolbar's right edge", () => {
    navigation.search = "employerId=2&kind=CONTRIBUTION";
    render(<SssPaymentsPage initialEmployerId="2" />);

    expect(screen.getByText("Contribution payments · 0 records")).toHaveClass("ml-auto", "text-right");
  });

  describe("draft rows", () => {
    const draftRow = {
      id: 11,
      kind: "LOAN" as const,
      status: "DRAFT" as const,
      employerName: "Basirat OPC",
      employerAddress: null,
      employerSssNumber: null,
      prn: "PRN-11",
      applicableMonth: 2,
      applicableYear: 2026,
      amountDue: "100.00",
      amountPaid: null,
      paymentType: null,
      payDate: null,
      sssBranch: null,
      transactionReference: null,
      employeeCount: 0,
      entries: [],
    };

    it("shows no Drafts button — drafts live in the list", () => {
      paymentsData.rows = [draftRow];
      render(<SssPaymentsPage initialEmployerId="2" />);

      expect(screen.queryByRole("button", { name: /Drafts/ })).not.toBeInTheDocument();
      expect(screen.getByRole("row", { name: "Continue SSS loan draft for FEB 2026" })).toBeInTheDocument();
      expect(screen.getByRole("option", { name: "Draft" })).toBeInTheDocument();
    });

    it("opens a draft row directly in the draft editor", async () => {
      const savedDraft = { ...draftRow, employerId: 2 };
      paymentsData.rows = [draftRow];
      paymentsData.reportDrafts = [savedDraft];
      render(<SssPaymentsPage initialEmployerId="2" />);

      fireEvent.click(screen.getByRole("row", { name: "Continue SSS loan draft for FEB 2026" }));

      expect(draftActions.openDraftInEditor).toHaveBeenCalledWith(
        savedDraft,
        "2",
        expect.objectContaining({ setError: paymentsData.setError }),
      );
      await waitFor(() => expect(navigation.push).toHaveBeenCalledWith("/payments/sss/loans/new?draftId=11"));
      expect(paymentActions.setViewReport).not.toHaveBeenCalled();
    });
  });

  it.each(["PENDING", "PAID"] as const)("opens a %s row in the report popup", (status) => {
    const reportRow = {
      id: status === "PAID" ? 22 : 21,
      kind: "LOAN" as const,
      status,
      employerName: "Basirat OPC",
      employerAddress: null,
      employerSssNumber: null,
      prn: `PRN-${status}`,
      applicableMonth: 2,
      applicableYear: 2026,
      amountDue: "100.00",
      amountPaid: status === "PAID" ? "100.00" : null,
      paymentType: null,
      payDate: null,
      sssBranch: null,
      transactionReference: null,
      employeeCount: 0,
      entries: [],
    };
    paymentsData.rows = [reportRow];
    render(<SssPaymentsPage initialEmployerId="2" />);

    fireEvent.click(screen.getByRole("row", { name: `View SSS loan report for FEB 2026` }));

    expect(paymentActions.setViewReport).toHaveBeenCalledWith(expect.objectContaining({ id: reportRow.id, prn: reportRow.prn }));
  });
});

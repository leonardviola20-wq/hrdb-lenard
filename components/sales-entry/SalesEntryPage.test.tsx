import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import SalesEntryPage from "@/app/sales-entry/page";

afterEach(() => {
  vi.unstubAllGlobals();
  window.history.replaceState(null, "", "/");
});

const branch = {
  key: "branch-1",
  employerId: 7,
  name: "Greenhills",
  address: "100 Main Street",
  contactNumber: "(02) 5555-0100",
  logo: "/logos/greenhills.png",
};
const comparisonBranch = {
  key: "branch-2",
  employerId: 8,
  name: "Shangri-la",
  address: "200 Main Street",
  contactNumber: null,
  logo: null,
};

const entry = {
  id: 1,
  date: "2026-12-01",
  employerId: 7,
  employerName: "Example Employer",
  branch: "Greenhills",
  address: "100 Main Street",
  grossSales: 100,
  serviceCharge: 0,
  deliveryCharge: 0,
  tip: 0,
  lessVat: 0,
  grossRefund: 0,
  localTax: 0,
  seniorDiscount: 0,
  pwdDiscount: 0,
  promoDiscount: 0,
  cashTender: 100,
  grabSales: 0,
  cardPayments: [],
  gcashPayment: 0,
  refund: 0,
  refundItems: [],
  vatSales: 0,
  vatCollected: 0,
  vatExempt: 0,
  pax: 1,
  tableCount: 1,
  netSales: 100,
  discounts: 0,
  grossReceipts: 100,
  cards: 0,
  refunds: 0,
  totalCollection: 100,
  averageSalesPerPax: 100,
};

const priorYearEntry = { ...entry, id: 2, date: "2025-11-15" };

function stubSalesEntryFetch(options: { canDeleteCardTypes?: boolean } = {}) {
  return vi.fn().mockImplementation((input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input), "http://localhost");
    if (url.pathname === "/api/sales-entry/cards") {
      return Promise.resolve({
        ok: true,
        json: async () => ({ cardType: { id: 2, name: "Mastercard" } }),
      });
    }
    if (url.pathname.startsWith("/api/sales-entry/cards/") && init?.method === "DELETE") {
      return Promise.resolve({ ok: true, json: async () => ({ ok: true }) });
    }
    const analyticsFrom = url.searchParams.get("analyticsFrom") ?? "";
    const analyticsTo = url.searchParams.get("analyticsTo") ?? "";
    const analyticsEntries = [entry, priorYearEntry].filter((item) => item.date >= analyticsFrom && item.date <= analyticsTo);
    return Promise.resolve({
      ok: true,
      json: async () => ({
        branches: [branch],
        cardTypes: [{ id: 1, name: "Visa" }],
        entries: url.searchParams.has("branch") ? [entry, priorYearEntry] : [],
        analyticsEntries,
        canDeleteCardTypes: options.canDeleteCardTypes === true,
      }),
    });
  });
}

async function openBranch(user: ReturnType<typeof userEvent.setup>, fetchMock: ReturnType<typeof stubSalesEntryFetch>) {
  render(<SalesEntryPage />);

  const branchSelector = await screen.findByLabelText("Branch");
  await waitFor(() => expect(branchSelector).toBeEnabled());
  expect(fetchMock.mock.calls.length).toBeGreaterThanOrEqual(1);
  expect(screen.queryByRole("heading", { name: "Analytics" })).not.toBeInTheDocument();
  const summaryRegion = await screen.findByRole("region", { name: "Sales analytics summary" });
  expect(summaryRegion).toBeInTheDocument();
  expect(within(summaryRegion).getByText("Gross Sales")).toBeInTheDocument();
  expect(within(summaryRegion).getByText("Net Sales")).toBeInTheDocument();
  expect(within(summaryRegion).getByText("Cards Sales")).toBeInTheDocument();
  expect(within(summaryRegion).getByText("Service Charge")).toBeInTheDocument();
  expect(within(summaryRegion).getByText("VAT Sales")).toBeInTheDocument();
  expect(within(summaryRegion).getByText("Avg. Sales / Pax")).toBeInTheDocument();
  const summaryButtons = within(summaryRegion).getAllByRole("button");
  expect(summaryButtons).toHaveLength(6);
  await user.click(summaryButtons[0]);
  expect(within(summaryRegion).getByText("Gross Receipts")).toBeInTheDocument();
  await user.click(summaryButtons[1]);
  expect(within(summaryRegion).getByText("Total Collection")).toBeInTheDocument();
  await user.click(summaryButtons[2]);
  expect(within(summaryRegion).getByText("Cash Sales")).toBeInTheDocument();
  await user.click(summaryButtons[2]);
  expect(within(summaryRegion).getByText("Grab Sales")).toBeInTheDocument();
  await user.click(summaryButtons[2]);
  expect(within(summaryRegion).getByText("Cards Sales")).toBeInTheDocument();
  await user.click(summaryButtons[3]);
  expect(within(summaryRegion).getByText("Discounts")).toBeInTheDocument();
  await user.click(summaryButtons[4]);
  expect(within(summaryRegion).getByText("VAT Collected")).toBeInTheDocument();
  await user.click(summaryButtons[4]);
  expect(within(summaryRegion).getByText("VAT Exempt")).toBeInTheDocument();
  await user.click(summaryButtons[4]);
  expect(within(summaryRegion).getByText("VAT Sales")).toBeInTheDocument();
  await user.click(summaryButtons[5]);
  expect(within(summaryRegion).getByText("Avg. Sales / Day")).toBeInTheDocument();
  await user.click(summaryButtons[5]);
  expect(within(summaryRegion).getByText("Avg. Sales / Week")).toBeInTheDocument();
  await user.click(summaryButtons[5]);
  expect(within(summaryRegion).getByText("Avg. Sales / Month")).toBeInTheDocument();
  await user.click(summaryButtons[5]);
  expect(within(summaryRegion).getByText("Avg. Sales / Pax")).toBeInTheDocument();

  await user.selectOptions(branchSelector, branch.key);
  expect(await screen.findByRole("img", { name: /Gross line chart by date and branch/ })).toBeInTheDocument();
  expect(screen.queryByRole("img", { name: "Greenhills logo" })).not.toBeInTheDocument();
  expect(screen.queryByText(branch.contactNumber)).not.toBeInTheDocument();
  expect(fetchMock.mock.calls.some(([input]) => String(input).includes(`branch=${encodeURIComponent(branch.name)}`))).toBe(true);
  await user.click(screen.getByRole("button", { name: "OK" }));
  await screen.findByRole("button", { name: "New Entry" });
  await screen.findByRole("row", { name: "Open sales entry 12/01/2026" });
  expect(screen.queryByRole("columnheader", { name: "Actions" })).not.toBeInTheDocument();
}

describe("SalesEntryPage", () => {
  it("filters chart analytics by date range and metric and lets users compare branches", async () => {
    const novemberEntry = {
      ...entry,
      date: "2026-11-15",
      grossSales: 340,
      netSales: 300,
      grossReceipts: 340,
      totalCollection: 340,
    };
    const comparisonEntry = {
      ...novemberEntry,
      id: 2,
      employerId: comparisonBranch.employerId,
      branch: comparisonBranch.name,
      grossSales: 180,
      netSales: 160,
      grossReceipts: 180,
      totalCollection: 180,
    };
    const fetchMock = vi.fn().mockImplementation(() => {
      return Promise.resolve({
        ok: true,
        json: async () => ({
          branches: [branch, comparisonBranch],
          cardTypes: [],
          entries: [],
          analyticsEntries: [novemberEntry, comparisonEntry],
          canDeleteCardTypes: false,
        }),
      });
    });
    const user = userEvent.setup();
    vi.stubGlobal("fetch", fetchMock);
    render(<SalesEntryPage />);

    const startDate = await screen.findByLabelText("Analytics start date");
    const endDate = screen.getByLabelText("Analytics end date");
    const branchFilter = screen.getByRole("button", { name: /All branches/ });
    const filterType = screen.getByLabelText("Filter type");
    expect(screen.queryByText("Compare branches")).not.toBeInTheDocument();
    expect(screen.queryByText("Date Range")).not.toBeInTheDocument();
    expect(screen.queryByText("Filter type")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Chart Type")).not.toBeInTheDocument();
    expect(screen.queryByRole("radiogroup", { name: "Chart Type" })).not.toBeInTheDocument();
    expect(within(filterType).getAllByRole("option").map((option) => option.textContent)).toEqual([
      "Gross", "Net", "Service Charge", "Grab", "Cards", "Cash", "Discounts", "Tax",
    ]);
    expect(branchFilter.compareDocumentPosition(startDate) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(endDate.compareDocumentPosition(filterType) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(filterType.compareDocumentPosition(screen.getByRole("region", { name: "Sales analytics line chart" })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    fireEvent.change(startDate, { target: { value: "2026-11-01" } });
    fireEvent.change(endDate, { target: { value: "2026-11-30" } });
    await waitFor(() => expect(fetchMock.mock.calls.some(([input]) =>
      String(input).includes("analyticsFrom=2026-11-01")
      && String(input).includes("analyticsTo=2026-11-30"),
    )).toBe(true));

    await user.selectOptions(filterType, "netSales");
    expect(screen.getByRole("img", { name: /Net line chart by date and branch/ })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: /Net bar chart by date and branch/ })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: /Net stacked bar chart by date and branch/ })).toBeInTheDocument();

    expect(within(screen.getAllByRole("list", { name: "Chart legend" })[0]).getAllByRole("listitem")).toHaveLength(2);
    expect(within(screen.getAllByRole("list", { name: "Chart legend" })[0]).getByText("GH")).toBeInTheDocument();
    expect(within(screen.getAllByRole("list", { name: "Chart legend" })[0]).getByText("AS")).toBeInTheDocument();

    const stackedChart = screen.getByRole("img", { name: /Net stacked bar chart by date and branch/ });
    const stackedSegments = Array.from(stackedChart.querySelectorAll("rect")).filter((bar) =>
      bar.querySelector("title")?.textContent?.includes("2026-11-15"),
    );
    expect(stackedSegments).toHaveLength(2);
    expect(stackedSegments[0]?.getAttribute("x")).toBe(stackedSegments[1]?.getAttribute("x"));
    const stackedSegment = stackedSegments.find((bar) => bar.getAttribute("aria-label")?.startsWith("Greenhills, 2026-11-15"));
    expect(stackedSegment).toBeDefined();
    if (!stackedSegment) throw new Error("Expected the Greenhills November 15 stacked segment");
    fireEvent.mouseEnter(stackedSegment);
    const stackedTooltip = stackedChart.querySelector('g[role="tooltip"]');
    expect(stackedTooltip).toHaveTextContent("Greenhills · Nov 15, 2026");
    expect(stackedTooltip).toHaveTextContent("Net: ₱ 300.00");
    fireEvent.mouseLeave(stackedSegment);
    expect(stackedChart.querySelector('g[role="tooltip"]')).toBeNull();
    fireEvent.focus(stackedSegment);
    expect(stackedChart.querySelector('g[role="tooltip"]')).toHaveTextContent("Net: ₱ 300.00");
    fireEvent.blur(stackedSegment);
    expect(stackedChart.querySelector('g[role="tooltip"]')).toBeNull();

    const barChart = screen.getByRole("img", { name: /Net bar chart by date and branch/ });
    const barSegment = Array.from(barChart.querySelectorAll("rect")).find((bar) =>
      bar.getAttribute("aria-label")?.startsWith("Greenhills, 2026-11-15"),
    );
    expect(barSegment).toBeDefined();
    if (!barSegment) throw new Error("Expected the Greenhills November 15 bar");
    fireEvent.mouseEnter(barSegment);
    const barTooltip = barChart.querySelector('g[role="tooltip"]');
    expect(barTooltip).toHaveTextContent("Greenhills · Nov 15, 2026");
    expect(barTooltip).toHaveTextContent("Net: ₱ 300.00");
    expect(barTooltip?.querySelector("text")).toHaveAttribute("text-anchor", "end");
    fireEvent.mouseLeave(barSegment);
    expect(barChart.querySelector('g[role="tooltip"]')).toBeNull();

    const lineChart = screen.getByRole("img", { name: /Net line chart by date and branch/ });
    const chartPoint = lineChart.querySelector('circle[aria-label^="Greenhills, 2026-11-15"]');
    expect(chartPoint).not.toBeNull();
    if (!chartPoint) throw new Error("Expected the Greenhills November 15 line point");
    fireEvent.mouseEnter(chartPoint);
    const pointTooltip = lineChart.querySelector('g[role="tooltip"]');
    expect(pointTooltip).not.toBeNull();
    if (!pointTooltip) throw new Error("Expected the line point tooltip");
    expect(pointTooltip).toHaveTextContent("Greenhills · Nov 15, 2026");
    expect(pointTooltip).toHaveTextContent("Net: ₱ 300.00");
    expect(pointTooltip.querySelector("text")).toHaveAttribute("text-anchor", "end");
    fireEvent.mouseLeave(chartPoint);
    expect(lineChart.querySelector('g[role="tooltip"]')).toBeNull();
    fireEvent.focus(chartPoint);
    const focusedTooltip = lineChart.querySelector('g[role="tooltip"]');
    expect(focusedTooltip).toHaveTextContent("Net: ₱ 300.00");
    fireEvent.blur(chartPoint);
    expect(lineChart.querySelector('g[role="tooltip"]')).toBeNull();

    await user.click(branchFilter);
    expect(screen.getByRole("dialog", { name: "Compare branches" })).toBeInTheDocument();
    await user.click(screen.getByLabelText("Greenhills"));
    const remainingChartLegend = screen.getAllByRole("list", { name: "Chart legend" })[0];
    expect(within(remainingChartLegend).getAllByRole("listitem")).toHaveLength(1);
    expect(within(remainingChartLegend).getByText("AS")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Clear" }));
    expect(screen.getByRole("status")).toHaveTextContent("Select at least one branch");
    await user.click(screen.getByRole("button", { name: "Select all" }));
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog", { name: "Compare branches" })).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Analytics month")).not.toBeInTheDocument();
  });

  it("shows the previous full month's analytics when the current month has no sales", async () => {
    const novemberEntry = {
      ...entry,
      date: "2026-11-15",
      grossSales: 340,
      netSales: 300,
      grossReceipts: 340,
      totalCollection: 340,
    };

    const requestedRanges: Array<{ from: string; to: string }> = [];
    const fetchMock = vi.fn().mockImplementation((input: RequestInfo | URL) => {
      const url = new URL(String(input), "http://localhost");
      const from = url.searchParams.get("analyticsFrom") ?? "";
      const to = url.searchParams.get("analyticsTo") ?? "";
      requestedRanges.push({ from, to });
      const entriesInRange = novemberEntry.date >= from && novemberEntry.date <= to ? [novemberEntry] : [];
      return Promise.resolve({
        ok: true,
        json: async () => ({
          branches: [branch],
          cardTypes: [],
          entries: [],
          analyticsEntries: entriesInRange,
          canDeleteCardTypes: false,
        }),
      });
    });
    vi.stubGlobal("fetch", fetchMock);
    render(<SalesEntryPage />);

    await waitFor(() => expect(requestedRanges.some((range) => range.from === "2026-11-01" && range.to === "2026-11-30")).toBe(true));
    expect(requestedRanges.some((range) => range.from === "2026-12-01")).toBe(true);
    const summaryRegion = await screen.findByRole("region", { name: "Sales analytics summary" });
    await waitFor(() => expect(within(summaryRegion).getByText("Gross Sales").closest("button")).toHaveAttribute("aria-label", expect.stringContaining("340.00")));
    expect(within(summaryRegion).getByText("Gross Sales").closest("button")).toHaveAttribute("aria-label", expect.stringContaining("for Nov 2026"));
    expect(screen.queryByText("No sales entries found for this date range and branch selection.")).not.toBeInTheDocument();
    await waitFor(() => expect(screen.getByLabelText("Analytics start date")).toHaveValue("2026-11-01"));
    expect(screen.getByLabelText("Analytics end date")).toHaveValue("2026-11-30");
    expect(screen.getByRole("img", { name: /Gross line chart by date and branch/ })).toBeInTheDocument();
    expect(screen.queryByText("Updating analytics...")).not.toBeInTheDocument();
  });

  it("shows branch analytics refresh progress in a popup status notice", async () => {
    type MockResponse = { ok: boolean; json: () => Promise<unknown> };
    let resolveBranchRequest: (response: MockResponse) => void = () => {
      throw new Error("Branch analytics request was not started");
    };
    const fetchMock = vi.fn().mockImplementation((input: RequestInfo | URL) => {
      const url = new URL(String(input), "http://localhost");
      if (url.searchParams.has("branch")) {
        return new Promise<MockResponse>((resolve) => {
          resolveBranchRequest = resolve;
        });
      }
      return Promise.resolve({
        ok: true,
        json: async () => ({ branches: [branch], cardTypes: [], entries: [], analyticsEntries: [], canDeleteCardTypes: false }),
      });
    });
    const user = userEvent.setup();
    vi.stubGlobal("fetch", fetchMock);
    render(<SalesEntryPage />);

    const branchSelector = await screen.findByLabelText("Branch");
    await waitFor(() => expect(branchSelector).toBeEnabled());
    await user.selectOptions(branchSelector, branch.key);

    const notice = await screen.findByText("Updating analytics...");
    expect(notice.closest('[role="status"]')).toHaveClass("fixed");
    expect(screen.queryByText("Updating analytics...", { selector: "p" })).not.toBeInTheDocument();

    resolveBranchRequest({
      ok: true,
      json: async () => ({ branches: [branch], cardTypes: [], entries: [entry], analyticsEntries: [entry], canDeleteCardTypes: false }),
    });
    expect(await screen.findByRole("img", { name: /Gross line chart by date and branch/ })).toBeInTheDocument();
  });

  it("loads branch entries only after confirmation and returns to a preselected chooser", async () => {
    const user = userEvent.setup();
    const fetchMock = stubSalesEntryFetch();
    vi.stubGlobal("fetch", fetchMock);

    await openBranch(user, fetchMock);

    expect(fetchMock.mock.calls.length).toBeGreaterThanOrEqual(2);
    expect(screen.getByRole("navigation", { name: "Breadcrumb" })).toHaveTextContent("Sales Entry");
    expect(screen.getByRole("heading", { name: "Greenhills" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Sales Entry" })).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Analytics" })).not.toBeInTheDocument();
    expect(screen.queryByRole("article", { name: /Gross Sales:/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Change Branch" })).not.toBeInTheDocument();
    expect(screen.getByLabelText("Month")).toHaveValue("");
    expect(screen.getByLabelText("Year")).toHaveValue("");
    const cardsButton = screen.getByRole("button", { name: "Cards" });
    expect(cardsButton.parentElement).toHaveClass("ml-auto");
    expect(screen.getByLabelText("Year").compareDocumentPosition(cardsButton) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByRole("img", { name: "Greenhills logo" })).toBeInTheDocument();
    expect(screen.getByText(branch.contactNumber)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Greenhills" }).closest("header")).toHaveClass("border-b");

    const branchHeading = screen.getByRole("heading", { name: "Greenhills" });
    const newEntryButton = screen.getByRole("button", { name: "New Entry" });
    expect(branchHeading.compareDocumentPosition(newEntryButton) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    await user.click(screen.getByRole("button", { name: "Sales Entry" }));
    expect(await screen.findByRole("heading", { name: "Sales Entry" })).toBeInTheDocument();
    expect(await screen.findByLabelText("Branch")).toHaveValue(branch.key);
    expect(screen.getByRole("img", { name: /Gross line chart by date and branch/ })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "New Entry" })).not.toBeInTheDocument();
  });

  it("restores the branch view from the URL after mount (refresh-safe, hydration-safe)", async () => {
    window.history.replaceState(null, "", "/sales-entry?branch=branch-1&month=2026-12");
    const fetchMock = stubSalesEntryFetch();
    vi.stubGlobal("fetch", fetchMock);
    render(<SalesEntryPage />);

    expect(await screen.findByRole("heading", { name: "Greenhills" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "New Entry" })).toBeInTheDocument();
    expect(screen.queryByLabelText("Branch")).not.toBeInTheDocument();
    expect(fetchMock.mock.calls.some(([input]) => String(input).includes("branch=Greenhills"))).toBe(true);
  });

  it("loads all branch entries by default and applies optional month and year filters", async () => {
    const user = userEvent.setup();
    const fetchMock = stubSalesEntryFetch();
    vi.stubGlobal("fetch", fetchMock);
    await openBranch(user, fetchMock);

    expect(screen.getByRole("row", { name: "Open sales entry 12/01/2026" })).toBeInTheDocument();
    expect(screen.getByRole("row", { name: "Open sales entry 11/15/2025" })).toBeInTheDocument();
    expect(screen.getByLabelText("Month")).toHaveValue("");
    expect(screen.getByLabelText("Year")).toHaveValue("");

    await user.selectOptions(screen.getByLabelText("Month"), "11");
    expect(screen.queryByRole("row", { name: "Open sales entry 12/01/2026" })).not.toBeInTheDocument();
    expect(screen.getByRole("row", { name: "Open sales entry 11/15/2025" })).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText("Year"), "2026");
    await user.selectOptions(screen.getByLabelText("Month"), "12");
    expect(screen.getByRole("row", { name: "Open sales entry 12/01/2026" })).toBeInTheDocument();
    expect(screen.queryByRole("row", { name: "Open sales entry 11/15/2025" })).not.toBeInTheDocument();
  });

  it("toggles the mobile entry filters and hides the branch address below sm", async () => {
    const user = userEvent.setup();
    const fetchMock = stubSalesEntryFetch();
    vi.stubGlobal("fetch", fetchMock);
    await openBranch(user, fetchMock);

    const filterPanel = document.getElementById("sales-entry-entry-filters");
    const showFilters = screen.getByRole("button", { name: "Show entry filters" });
    expect(filterPanel).toHaveClass("hidden", "sm:flex");
    expect(showFilters).toHaveClass("sm:hidden");
    expect(showFilters).toHaveAttribute("aria-expanded", "false");
    expect(filterPanel).toHaveClass("col-span-full", "row-start-2");
    expect(screen.getByRole("button", { name: "Cards" }).parentElement).toHaveClass("col-start-4", "row-start-1");
    expect(screen.getByText("100 Main Street")).toHaveClass("hidden", "sm:block");
    expect(screen.getByText(branch.contactNumber)).toBeInTheDocument();

    await user.click(showFilters);
    expect(screen.getByRole("button", { name: "Hide entry filters" })).toHaveAttribute("aria-expanded", "true");
    expect(filterPanel).toHaveClass("flex");
    await user.click(screen.getByRole("button", { name: "Hide entry filters" }));
    expect(filterPanel).toHaveClass("hidden", "sm:flex");
  });

  it("shows the refined sales entry columns with a totals footer", async () => {
    const user = userEvent.setup();
    const fetchMock = stubSalesEntryFetch();
    vi.stubGlobal("fetch", fetchMock);
    await openBranch(user, fetchMock);

    const headers = screen.getAllByRole("columnheader").map((header) => header.textContent);
    expect(headers).toEqual(["Date", "Gross Sales", "Collections", "Cash", "Card", "Grab", "Discounts", "VAT Sales", "VAT Collected", "VAT Exempt", "Net Sales", "Gross Receipts", "Service Charge", "Tip"]);
    const row = screen.getByRole("row", { name: "Open sales entry 12/01/2026" });
    expect(within(row).getAllByRole("cell").map((cell) => cell.textContent)).toEqual([
      "12/01/2026", "100.00", "100.00", "100.00", "0.00", "0.00", "0.00", "0.00", "0.00", "0.00", "100.00", "100.00", "0.00", "0.00",
    ]);
    // The Date cell carries its own neutral tint so the global even-row stripe
    // does not show through as banded white/slate bands.
    expect(within(row).getAllByRole("cell")[0]).toHaveClass("bg-slate-50");
    const totalsRow = screen.getByRole("row", { name: "Sales entry totals" });
    expect(totalsRow).toHaveTextContent("Total");
    expect(totalsRow).toHaveTextContent("200.00");
    expect(totalsRow.textContent).not.toContain("₱");
    for (const name of ["VAT Collected", "VAT Exempt"]) {
      expect(screen.getByRole("columnheader", { name })).toHaveClass("hidden", "xl:block");
    }
    expect(screen.getByRole("columnheader", { name: "VAT Sales" })).toHaveClass("hidden", "sm:block");
    expect(screen.getByRole("columnheader", { name: "Collections" })).toHaveClass("hidden", "md:block", "xl:hidden");
    for (const name of ["Cash", "Card", "Grab"]) {
      expect(screen.getByRole("columnheader", { name })).toHaveClass("hidden", "xl:block");
    }
    for (const name of ["Gross Sales"]) {
      expect(screen.getByRole("columnheader", { name })).toHaveClass("hidden", "sm:block");
    }
    for (const name of ["Discounts"]) {
      expect(screen.getByRole("columnheader", { name })).toHaveClass("hidden", "md:block");
    }
    expect(screen.getByRole("columnheader", { name: "Service Charge" })).toHaveClass("hidden", "xl:block");
    expect(screen.getByRole("columnheader", { name: "Tip" })).toHaveClass("hidden", "xl:block");
    expect(screen.getByRole("columnheader", { name: "Gross Receipts" })).toHaveClass("md:hidden", "xl:block");
    for (const name of ["Date", "Net Sales"]) {
      expect(screen.getByRole("columnheader", { name })).not.toHaveClass("hidden");
    }
  });

  it("saves card types from the toolbar and makes them available for entry", async () => {
    const user = userEvent.setup();
    const fetchMock = stubSalesEntryFetch();
    vi.stubGlobal("fetch", fetchMock);
    await openBranch(user, fetchMock);

    await user.click(screen.getByRole("button", { name: "Cards" }));
    const addCardDialog = await screen.findByRole("dialog", { name: "Add Card Type" });
    const savedCardTypes = within(addCardDialog).getByRole("region", { name: "Saved card types" });
    expect(within(savedCardTypes).getByText("Visa")).toBeInTheDocument();
    await user.type(within(addCardDialog).getByLabelText("Card type name"), "Mastercard");
    await user.click(within(addCardDialog).getByRole("button", { name: "Save Card" }));
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Add Card Type" })).not.toBeInTheDocument());
    expect(screen.getByRole("status")).toHaveTextContent('Card type "Mastercard" saved.');
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/sales-entry/cards",
      expect.objectContaining({ method: "POST", body: JSON.stringify({ name: "Mastercard" }) }),
    );
    await user.click(screen.getByRole("button", { name: "Cards" }));
    const updatedCardTypeDialog = await screen.findByRole("dialog", { name: "Add Card Type" });
    const updatedCardTypes = within(updatedCardTypeDialog).getByRole("region", { name: "Saved card types" });
    expect(within(updatedCardTypes).getByText("Visa")).toBeInTheDocument();
    expect(within(updatedCardTypes).getByText("Mastercard")).toBeInTheDocument();
    await user.click(within(updatedCardTypeDialog).getByRole("button", { name: "Close Add Card dialog" }));

    await user.click(screen.getByRole("button", { name: "New Entry" }));
    const entryDialog = await screen.findByRole("dialog", { name: "New Sales Entry" });
    const cardPaymentButton = within(entryDialog).getByRole("button", { name: "Card" });
    expect(within(entryDialog).queryByLabelText("Card type")).not.toBeInTheDocument();
    await user.click(cardPaymentButton);
    const cardPaymentDialog = await screen.findByRole("dialog", { name: "Card Payments" });
    const selectorDialog = await screen.findByRole("dialog", { name: "Select Card Type" });
    const cardTypeSelect = within(selectorDialog).getByRole("combobox", { name: "Card type" });
    expect(cardTypeSelect).toHaveFocus();
    expect(within(cardTypeSelect).getAllByRole("option").map((option) => option.textContent)).toEqual([
      "Mastercard",
      "Visa",
    ]);
    await user.keyboard("{Enter}");
    expect(screen.queryByRole("dialog", { name: "Select Card Type" })).not.toBeInTheDocument();
    const stagedAmount = within(cardPaymentDialog).getByLabelText("Mastercard Amount");
    expect(stagedAmount).toHaveFocus();
    await user.clear(stagedAmount);
    await user.type(stagedAmount, "250");
    expect(within(entryDialog).getByLabelText("Card payment total")).toHaveTextContent("250.00");
    await user.click(within(cardPaymentDialog).getByRole("button", { name: "Add card payment" }));
    const secondSelectorDialog = await screen.findByRole("dialog", { name: "Select Card Type" });
    const secondCardTypeSelect = within(secondSelectorDialog).getByRole("combobox", { name: "Card type" });
    expect(within(secondCardTypeSelect).getAllByRole("option").map((option) => option.textContent)).toEqual(["Visa"]);
    await user.keyboard("{Enter}");
    const visaAmount = within(cardPaymentDialog).getByLabelText("Visa Amount");
    await user.clear(visaAmount);
    await user.type(visaAmount, "50");
    await user.tab();
    expect(within(entryDialog).getByLabelText("Card payment total")).toHaveTextContent("300.00");
    expect(visaAmount).toHaveValue("50.00");
    expect(within(cardPaymentDialog).getByText("All saved card types are already in this entry.")).toBeInTheDocument();
    await user.click(within(cardPaymentDialog).getByRole("button", { name: "Done" }));
    expect(screen.queryByRole("dialog", { name: "Card Payments" })).not.toBeInTheDocument();
    await user.click(within(entryDialog).getByRole("button", { name: "Card" }));
    const reopenedCardDialog = await screen.findByRole("dialog", { name: "Card Payments" });
    expect(within(reopenedCardDialog).queryByRole("dialog", { name: "Select Card Type" })).not.toBeInTheDocument();
    expect(within(reopenedCardDialog).queryByRole("combobox", { name: "Card type" })).not.toBeInTheDocument();
    expect(within(reopenedCardDialog).getByRole("button", { name: "Add card payment" })).toBeEnabled();
    expect(within(reopenedCardDialog).getByRole("button", { name: "Add card payment" })).toHaveFocus();
    await user.click(within(reopenedCardDialog).getByRole("button", { name: "Add card payment" }));
    const emptySelectorDialog = await screen.findByRole("dialog", { name: "Select Card Type" });
    expect(within(emptySelectorDialog).getByText("Card not on the list?")).toBeInTheDocument();
    await user.click(within(emptySelectorDialog).getByRole("button", { name: "Close Select Card Type dialog" }));
    expect(within(reopenedCardDialog).getByLabelText("Mastercard Amount")).toHaveValue("250.00");
    expect(within(reopenedCardDialog).getByLabelText("Visa Amount")).toHaveFocus();
    expect(within(reopenedCardDialog).getByLabelText("Visa Amount")).toHaveValue("50");
    await user.click(within(reopenedCardDialog).getByRole("button", { name: "Done" }));
  });

  it("lets admin users delete a saved card type from the Cards dialog", async () => {
    const user = userEvent.setup();
    const fetchMock = stubSalesEntryFetch({ canDeleteCardTypes: true });
    const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(true);
    vi.stubGlobal("fetch", fetchMock);
    await openBranch(user, fetchMock);

    await user.click(screen.getByRole("button", { name: "Cards" }));
    const dialog = await screen.findByRole("dialog", { name: "Add Card Type" });
    const saved = within(dialog).getByRole("region", { name: "Saved card types" });
    await user.click(within(saved).getByRole("button", { name: "Delete Visa card type" }));

    expect(confirmSpy).toHaveBeenCalledWith(
      'Delete card type "Visa"? It will no longer appear for new entries.',
    );
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith("/api/sales-entry/cards/1", { method: "DELETE" });
      expect(within(saved).queryByText("Visa")).not.toBeInTheDocument();
    });
    confirmSpy.mockRestore();
  });

  it("hides card type deletion from non-admin users", async () => {
    const user = userEvent.setup();
    const fetchMock = stubSalesEntryFetch({ canDeleteCardTypes: false });
    vi.stubGlobal("fetch", fetchMock);
    await openBranch(user, fetchMock);

    await user.click(screen.getByRole("button", { name: "Cards" }));
    const dialog = await screen.findByRole("dialog", { name: "Add Card Type" });
    const saved = within(dialog).getByRole("region", { name: "Saved card types" });
    expect(within(saved).getByText("Visa")).toBeInTheDocument();
    expect(within(saved).queryByRole("button", { name: /Delete/ })).not.toBeInTheDocument();
  });

  it("shows a branch/date duplicate conflict returned by the save API", async () => {
    const user = userEvent.setup();
    const baseFetch = stubSalesEntryFetch();
    const fetchMock = vi.fn().mockImplementation((input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(String(input), "http://localhost");
      if (url.pathname === "/api/sales-entry" && init?.method === "POST") {
        return Promise.resolve({
          ok: false,
          json: async () => ({ error: "A Sales Entry already exists for this branch and date." }),
        });
      }
      return baseFetch(input);
    });
    vi.stubGlobal("fetch", fetchMock);
    await openBranch(user, fetchMock);

    await user.click(screen.getByRole("button", { name: "New Entry" }));
    const dialog = await screen.findByRole("dialog", { name: "New Sales Entry" });
    await user.click(within(dialog).getByRole("button", { name: "Save Sales Entry" }));
    expect(await within(dialog).findByRole("alert")).toHaveTextContent(
      "A Sales Entry already exists for this branch and date.",
    );
    expect(screen.getByRole("dialog", { name: "New Sales Entry" })).toBeInTheDocument();
  });

  it("formats calculated totals with grouping and two decimal places", async () => {
    const user = userEvent.setup();
    const fetchMock = stubSalesEntryFetch();
    vi.stubGlobal("fetch", fetchMock);
    await openBranch(user, fetchMock);

    await user.click(screen.getByRole("button", { name: "New Entry" }));
    const dialog = await screen.findByRole("dialog", { name: "New Sales Entry" });
    await user.clear(within(dialog).getByLabelText("Gross Sales"));
    await user.type(within(dialog).getByLabelText("Gross Sales"), "1234.5");
    await user.clear(within(dialog).getByLabelText("VAT Sales"));
    await user.type(within(dialog).getByLabelText("VAT Sales"), "1234.5");
    await user.clear(within(dialog).getByLabelText("Cash Tender"));
    await user.type(within(dialog).getByLabelText("Cash Tender"), "1234.5");
    await user.clear(within(dialog).getByLabelText("Total Number of Pax"));
    await user.type(within(dialog).getByLabelText("Total Number of Pax"), "1");

    const calculatedSection = within(dialog).getByRole("heading", { name: "Calculated Totals" }).parentElement;
    const calculatedCards = calculatedSection?.querySelectorAll("div.rounded-lg.border");
    expect(calculatedCards).toHaveLength(2);
    expect(calculatedCards?.[0]).toHaveTextContent("Gross Receipts");
    expect(calculatedCards?.[0]).toHaveTextContent("1,234.50");
    expect(calculatedCards?.[0]).toHaveClass("bg-blue-50");
    expect(calculatedCards?.[1]).toHaveTextContent("Net Sales");
    expect(calculatedCards?.[1]).toHaveTextContent("1,234.50");
    expect(calculatedCards?.[1]).toHaveClass("bg-emerald-50");
    expect(calculatedSection).not.toHaveTextContent("Average Sales per Pax");
    expect(calculatedSection?.textContent?.match(/1,234\.50/g) ?? []).toHaveLength(2);
  });

  it("moves focus with Enter instead of submitting the entry form", async () => {
    const user = userEvent.setup();
    const fetchMock = stubSalesEntryFetch();
    vi.stubGlobal("fetch", fetchMock);
    await openBranch(user, fetchMock);

    await user.click(screen.getByRole("button", { name: "New Entry" }));
    const dialog = await screen.findByRole("dialog", { name: "New Sales Entry" });
    const dateInput = within(dialog).getByLabelText("Sales Date");
    const tip = within(dialog).getByLabelText("Tip");
    const grossSales = within(dialog).getByLabelText("Gross Sales");
    const serviceCharge = within(dialog).getByLabelText("Service Charge");

    dateInput.focus();
    await user.keyboard("{Enter}");
    expect(tip).toHaveFocus();

    await user.keyboard("{Enter}");
    expect(grossSales).toHaveFocus();

    await user.keyboard("{Enter}");
    expect(serviceCharge).toHaveFocus();
    expect(screen.getByRole("dialog", { name: "New Sales Entry" })).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalledWith("/api/sales-entry", expect.objectContaining({ method: "POST" }));

    const grabSales = within(dialog).getByLabelText("Grab Sales");
    const cardButton = within(dialog).getByRole("button", { name: "Card" });
    const cashTender = within(dialog).getByLabelText("Cash Tender");
    const gcash = within(dialog).getByLabelText("GCash Payment");

    grabSales.focus();
    await user.tab();
    expect(cardButton).toHaveFocus();

    cashTender.focus();
    await user.keyboard("{Enter}");
    expect(grabSales).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(cardButton).toHaveFocus();
    await user.keyboard("{Enter}");
    const cardPaymentsDialog = await screen.findByRole("dialog", { name: "Card Payments" });
    await user.click(within(cardPaymentsDialog).getByRole("button", { name: "Done" }));
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Card Payments" })).not.toBeInTheDocument());

    cashTender.focus();
    await user.tab();
    expect(grabSales).toHaveFocus();
    await user.tab();
    expect(cardButton).toHaveFocus();

    gcash.focus();
    await user.keyboard("{Enter}");
    expect(within(dialog).getByLabelText("Senior")).toHaveFocus();

    const vatExempt = within(dialog).getByLabelText("VAT Exempt");
    const pax = within(dialog).getByLabelText("Total Number of Pax");
    const tableCount = within(dialog).getByLabelText("Table Count");
    const vatSales = within(dialog).getByLabelText("VAT Sales");
    const vatCollected = within(dialog).getByLabelText("VAT Collected");
    const saveButton = within(dialog).getByRole("button", { name: "Save Sales Entry" });

    vatSales.focus();
    await user.keyboard("{Enter}");
    expect(vatCollected).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(vatExempt).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(pax).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(tableCount).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(saveButton).toHaveFocus();
    expect(fetchMock).not.toHaveBeenCalledWith("/api/sales-entry", expect.objectContaining({ method: "POST" }));

    vatSales.focus();
    await user.tab();
    expect(vatCollected).toHaveFocus();
    await user.tab();
    expect(vatExempt).toHaveFocus();
    await user.tab();
    expect(pax).toHaveFocus();
    await user.tab();
    expect(tableCount).toHaveFocus();
    expect(fetchMock).not.toHaveBeenCalledWith("/api/sales-entry", expect.objectContaining({ method: "POST" }));
  });

  it("focuses Gross Sales when a new entry dialog opens", async () => {
    const user = userEvent.setup();
    const fetchMock = stubSalesEntryFetch();
    vi.stubGlobal("fetch", fetchMock);
    await openBranch(user, fetchMock);

    await user.click(screen.getByRole("button", { name: "New Entry" }));
    const dialog = await screen.findByRole("dialog", { name: "New Sales Entry" });
    expect(within(dialog).getByLabelText("Gross Sales")).toHaveFocus();

    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "New Sales Entry" })).not.toBeInTheDocument());
    await user.click(screen.getByRole("row", { name: "Open sales entry 12/01/2026" }));
    await screen.findByRole("dialog", { name: "View Sales" });
    await user.click(within(screen.getByRole("dialog", { name: "View Sales" })).getByRole("button", { name: "Edit" }));
    const editDialog = await screen.findByRole("dialog", { name: "Edit Sales Entry" });
    expect(within(editDialog).getByLabelText("Gross Sales")).not.toHaveFocus();
  });

  it("scrolls the Senior entry to the bottom of the dialog's scroll area when it gains focus", async () => {
    const user = userEvent.setup();
    const fetchMock = stubSalesEntryFetch();
    vi.stubGlobal("fetch", fetchMock);
    await openBranch(user, fetchMock);

    await user.click(screen.getByRole("button", { name: "New Entry" }));
    const dialog = await screen.findByRole("dialog", { name: "New Sales Entry" });
    const senior = within(dialog).getByLabelText("Senior");
    const scroller = senior.closest("[data-sales-entry-scroller]") as HTMLElement;
    expect(scroller).not.toBeNull();
    const scrollTo = vi.fn();
    scroller.scrollTo = scrollTo;
    senior.focus();
    expect(scrollTo).toHaveBeenCalledWith(expect.objectContaining({ behavior: "smooth" }));
  });

  it("adds named refunds through the Refund routine and calculates Net Sales from VAT amounts", async () => {
    const user = userEvent.setup();
    const fetchMock = stubSalesEntryFetch();
    vi.stubGlobal("fetch", fetchMock);
    await openBranch(user, fetchMock);

    await user.click(screen.getByRole("button", { name: "New Entry" }));
    const dialog = await screen.findByRole("dialog", { name: "New Sales Entry" });
    await user.clear(within(dialog).getByLabelText("Gross Sales"));
    await user.type(within(dialog).getByLabelText("Gross Sales"), "1000");
    await user.clear(within(dialog).getByLabelText("VAT Sales"));
    await user.type(within(dialog).getByLabelText("VAT Sales"), "850");
    await user.tab();

    await user.click(within(dialog).getByRole("button", { name: "Refund" }));
    const refundDialog = await screen.findByRole("dialog", { name: "Refunds" });
    expect(within(refundDialog).getByText("No refunds added.")).toBeInTheDocument();

    await user.click(within(refundDialog).getByRole("button", { name: "Add refund" }));
    const nameInput = within(refundDialog).getByLabelText("Refund name");
    await user.type(nameInput, "Grab Food");
    const amountInput = within(refundDialog).getByLabelText("Amount");
    await user.type(amountInput, "100");
    await user.click(within(refundDialog).getByRole("button", { name: "Add Refund" }));
    expect(within(refundDialog).getByLabelText("Grab Food")).toBeInTheDocument();
    expect(within(refundDialog).getByLabelText("Refund total")).toHaveTextContent("100.00");

    await user.click(within(refundDialog).getByRole("button", { name: "Add refund" }));
    await user.type(within(refundDialog).getByLabelText("Refund name"), "Grab Ride");
    await user.type(within(refundDialog).getByLabelText("Amount"), "50");
    await user.click(within(refundDialog).getByRole("button", { name: "Add Refund" }));
    expect(within(refundDialog).getByLabelText("Grab Ride")).toBeInTheDocument();
    expect(within(refundDialog).getByLabelText("Refund total")).toHaveTextContent("150.00");
    expect(within(dialog).getByLabelText("Refund total")).toHaveTextContent("150.00");
    await user.click(within(refundDialog).getByRole("button", { name: "Done" }));
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Refunds" })).not.toBeInTheDocument());

    const calculatedSection = within(dialog).getByRole("heading", { name: "Calculated Totals" }).parentElement;
    expect(calculatedSection).toHaveTextContent("Net Sales");
    expect(calculatedSection).toHaveTextContent("850.00");
  });

  it("deletes an entry through the view dialog", async () => {
    const user = userEvent.setup();
    const fetchMock = stubSalesEntryFetch();
    const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(true);
    vi.stubGlobal("fetch", fetchMock);
    await openBranch(user, fetchMock);

    await user.click(screen.getByRole("row", { name: "Open sales entry 12/01/2026" }));
    const dialog = await screen.findByRole("dialog", { name: "View Sales" });
    await user.click(within(dialog).getByRole("button", { name: "Delete" }));

    expect(confirmSpy).toHaveBeenCalledWith("Delete this Sales Entry? This action cannot be undone.");
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith("/api/sales-entry/1", { method: "DELETE" });
      expect(screen.queryByRole("dialog", { name: "View Sales" })).not.toBeInTheDocument();
    });
    confirmSpy.mockRestore();
  });

  it("closes the view dialog after updating an entry from Edit", async () => {
    const user = userEvent.setup();
    const fetchMock = stubSalesEntryFetch();
    vi.stubGlobal("fetch", fetchMock);
    await openBranch(user, fetchMock);

    await user.click(screen.getByRole("row", { name: "Open sales entry 12/01/2026" }));
    const viewDialog = await screen.findByRole("dialog", { name: "View Sales" });
    await user.click(within(viewDialog).getByRole("button", { name: "Edit" }));
    const editDialog = await screen.findByRole("dialog", { name: "Edit Sales Entry" });
    await user.click(within(editDialog).getByRole("button", { name: "Update" }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith("/api/sales-entry/1", expect.objectContaining({ method: "PATCH" }));
      expect(screen.queryByRole("dialog", { name: "Edit Sales Entry" })).not.toBeInTheDocument();
      expect(screen.queryByRole("dialog", { name: "View Sales" })).not.toBeInTheDocument();
    });
  });

  it("uses the saved-list month and year filters for next-entry dates", async () => {
    const user = userEvent.setup();
    const fetchMock = stubSalesEntryFetch();
    vi.stubGlobal("fetch", fetchMock);
    await openBranch(user, fetchMock);

    const monthFilter = screen.getByLabelText("Month");
    const yearFilter = screen.getByLabelText("Year");
    await user.selectOptions(monthFilter, "12");
    await user.selectOptions(yearFilter, "2026");
    expect(monthFilter).toHaveValue("12");
    expect(yearFilter).toHaveValue("2026");
    expect(screen.getByRole("row", { name: "Open sales entry 12/01/2026" })).toBeInTheDocument();
    expect(screen.queryByRole("row", { name: "Open sales entry 11/15/2025" })).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Working on what month")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "New Entry" }));
    let dialog = await screen.findByRole("dialog", { name: "New Sales Entry" });
    expect(within(dialog).getByLabelText("Sales Date")).toHaveValue("2026-12-02");
    await user.click(within(dialog).getByRole("button", { name: "Close Sales Entry dialog" }));

    await user.selectOptions(monthFilter, "11");
    await user.selectOptions(yearFilter, "2026");
    await user.click(screen.getByRole("button", { name: "New Entry" }));
    dialog = await screen.findByRole("dialog", { name: "New Sales Entry" });
    expect(within(dialog).getByLabelText("Sales Date")).toHaveValue("2026-11-01");
  });

  it("advances the working month date after saving a new entry", async () => {
    let savedEntries = [entry, priorYearEntry];
    const fetchMock = vi.fn().mockImplementation((input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(String(input), "http://localhost");
      if (url.pathname === "/api/sales-entry" && init?.method === "POST") {
        savedEntries = [...savedEntries, { ...entry, id: 3, date: "2026-12-02" }];
        return Promise.resolve({ ok: true, json: async () => ({}) });
      }
      return Promise.resolve({
        ok: true,
        json: async () => ({
          branches: [branch],
          cardTypes: [],
          entries: url.searchParams.has("branch") ? savedEntries : [],
          analyticsEntries: [],
          canDeleteCardTypes: false,
        }),
      });
    });
    const user = userEvent.setup();
    vi.stubGlobal("fetch", fetchMock);
    await openBranch(user, fetchMock);
    await user.selectOptions(screen.getByLabelText("Month"), "12");
    await user.selectOptions(screen.getByLabelText("Year"), "2026");

    await user.click(screen.getByRole("button", { name: "New Entry" }));
    let dialog = await screen.findByRole("dialog", { name: "New Sales Entry" });
    expect(within(dialog).getByLabelText("Sales Date")).toHaveValue("2026-12-02");
    await user.click(within(dialog).getByRole("button", { name: "Save Sales Entry" }));
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "New Sales Entry" })).not.toBeInTheDocument());
    await screen.findByRole("row", { name: "Open sales entry 12/02/2026" });

    await user.click(screen.getByRole("button", { name: "New Entry" }));
    dialog = await screen.findByRole("dialog", { name: "New Sales Entry" });
    expect(within(dialog).getByLabelText("Sales Date")).toHaveValue("2026-12-03");
  });

  it("keeps the selected month and year filters after saving an entry", async () => {
    let savedEntries = [entry, priorYearEntry];
    const fetchMock = vi.fn().mockImplementation((input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(String(input), "http://localhost");
      if (url.pathname === "/api/sales-entry" && init?.method === "POST") {
        savedEntries = [...savedEntries, { ...entry, id: 3, date: "2026-12-02" }];
        return Promise.resolve({ ok: true, json: async () => ({}) });
      }
      return Promise.resolve({
        ok: true,
        json: async () => ({
          branches: [branch],
          cardTypes: [],
          entries: url.searchParams.has("branch") ? savedEntries : [],
          analyticsEntries: [],
          canDeleteCardTypes: false,
        }),
      });
    });
    const user = userEvent.setup();
    vi.stubGlobal("fetch", fetchMock);
    await openBranch(user, fetchMock);
    await user.selectOptions(screen.getByLabelText("Month"), "12");
    await user.selectOptions(screen.getByLabelText("Year"), "2026");

    await user.click(screen.getByRole("button", { name: "New Entry" }));
    const dialog = await screen.findByRole("dialog", { name: "New Sales Entry" });
    await user.click(within(dialog).getByRole("button", { name: "Save Sales Entry" }));
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "New Sales Entry" })).not.toBeInTheDocument());
    await screen.findByRole("row", { name: "Open sales entry 12/02/2026" });

    expect(screen.getByLabelText("Month")).toHaveValue("12");
    expect(screen.getByLabelText("Year")).toHaveValue("2026");
    expect(screen.queryByRole("row", { name: "Open sales entry 11/15/2025" })).not.toBeInTheDocument();
  });

  it("moves the working month forward when the next date crosses a month boundary", async () => {
    let savedEntries = [entry, { ...entry, id: 3, date: "2026-12-31" }, priorYearEntry];
    const fetchMock = vi.fn().mockImplementation((input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(String(input), "http://localhost");
      if (url.pathname === "/api/sales-entry" && init?.method === "POST") {
        savedEntries = [...savedEntries, { ...entry, id: 4, date: "2027-01-01" }];
        return Promise.resolve({ ok: true, json: async () => ({}) });
      }
      return Promise.resolve({
        ok: true,
        json: async () => ({
          branches: [branch],
          cardTypes: [],
          entries: url.searchParams.has("branch") ? savedEntries : [],
          analyticsEntries: [],
          canDeleteCardTypes: false,
        }),
      });
    });
    const user = userEvent.setup();
    vi.stubGlobal("fetch", fetchMock);
    await openBranch(user, fetchMock);
    await user.selectOptions(screen.getByLabelText("Month"), "12");
    await user.selectOptions(screen.getByLabelText("Year"), "2026");

    await user.click(screen.getByRole("button", { name: "New Entry" }));
    const dialog = await screen.findByRole("dialog", { name: "New Sales Entry" });
    expect(within(dialog).getByLabelText("Sales Date")).toHaveValue("2027-01-01");
    await user.click(within(dialog).getByRole("button", { name: "Save Sales Entry" }));
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "New Sales Entry" })).not.toBeInTheDocument());

    expect(screen.getByLabelText("Month")).toHaveValue("12");
    expect(screen.getByLabelText("Year")).toHaveValue("2026");

    await user.selectOptions(screen.getByLabelText("Month"), "");
    await user.selectOptions(screen.getByLabelText("Year"), "");
    await screen.findByRole("row", { name: "Open sales entry 01/01/2027" });

    await user.click(screen.getByRole("button", { name: "New Entry" }));
    const nextDialog = await screen.findByRole("dialog", { name: "New Sales Entry" });
    expect(within(nextDialog).getByLabelText("Sales Date")).toHaveValue("2027-01-02");
  });

  it("opens New and Edit in an accessible dialog and restores focus on close", async () => {
    const user = userEvent.setup();
    const fetchMock = stubSalesEntryFetch();
    vi.stubGlobal("fetch", fetchMock);
    await openBranch(user, fetchMock);

    await user.click(screen.getByRole("button", { name: "New Entry" }));
    const newDialog = await screen.findByRole("dialog", { name: "New Sales Entry" });
    expect(newDialog).toHaveClass("max-w-4xl");
    expect(within(newDialog).getByRole("img", { name: "Greenhills logo" })).toBeInTheDocument();
    expect(within(newDialog).getByText(branch.contactNumber)).toBeInTheDocument();
    expect(within(newDialog).getByRole("heading", { name: "Greenhills" }).closest("header")).toHaveClass("border-b");
    const dateSelector = within(newDialog).getByLabelText("Sales Date");
    expect(dateSelector.parentElement).not.toHaveClass("rounded-lg", "border");
    expect(dateSelector).toHaveClass("w-44");
    const tipField = within(newDialog).getByLabelText("Tip");
    expect(tipField.parentElement).toHaveClass("flex", "items-center", "gap-3");
    expect(tipField.parentElement?.parentElement).toHaveClass("ml-auto");
    expect(tipField.parentElement?.parentElement?.parentElement).toBe(dateSelector.parentElement);
    expect(
      within(newDialog).getByRole("heading", { name: "Greenhills" })
        .compareDocumentPosition(dateSelector) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    const grossSalesHeading = within(newDialog).getByRole("heading", { name: "Gross Sales" });
    const grossSalesSection = grossSalesHeading.parentElement;
    const grossSalesInput = within(newDialog).getByLabelText("Gross Sales");
    expect(grossSalesInput).toHaveAttribute("type", "text");
    expect(grossSalesInput).toHaveAttribute("inputmode", "decimal");
    expect(grossSalesInput).toHaveFocus();
    expect(grossSalesInput).toHaveValue("");
    const grossSalesCard = grossSalesInput.closest("div.rounded-lg.border");
    const grossSalesRow = grossSalesInput.closest("div.grid");
    expect(grossSalesCard).toHaveClass("rounded-lg", "border", "bg-white");
    expect(grossSalesRow).toHaveClass("grid", "grid-cols-2", "md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1.2fr)]");
    expect(grossSalesInput).toHaveClass("md:col-span-3");

    const serviceChargeRow = within(newDialog).getByLabelText("Service Charge").closest("div.grid");
    expect(serviceChargeRow?.textContent).toContain("Delivery Charge");
    const lessVatRow = within(newDialog).getByLabelText("Less VAT").closest("div.grid");
    expect(lessVatRow?.textContent).toContain("Plus Local Tax");
    const grossRefundRow = within(newDialog).getByLabelText("Less Gross Refund").closest("div.grid");
    expect(grossRefundRow?.textContent).toContain("Less Discount");
    const grossSalesContent = within(grossSalesSection ?? newDialog);
    const grossReceiptsLabel = grossSalesContent.getByText("Gross Receipts", { exact: true });
    const grossReceiptsRow = grossReceiptsLabel.closest("div.grid");
    expect(grossReceiptsRow).toHaveClass("md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1.2fr)]");
    expect(grossReceiptsRow?.lastElementChild).toHaveClass("md:col-span-3");
    expect(grossReceiptsLabel).toHaveClass("text-base");
    expect(grossReceiptsRow?.lastElementChild).toHaveClass("text-lg", "font-bold");
    expect(grossReceiptsRow?.closest("div.rounded-lg.border")).toBe(grossSalesCard);
    expect(grossSalesContent.queryByText("Net Sales", { exact: true })).not.toBeInTheDocument();
    const totalsHeading = within(newDialog).getByRole("heading", { name: "Totals" });
    const totalsContent = within(totalsHeading.parentElement ?? newDialog);
    expect(totalsContent.queryByText("Net Sales", { exact: true })).not.toBeInTheDocument();
    expect(totalsContent.getByText("Average Sales per Pax", { exact: true })).toBeInTheDocument();

    const discountsHeading = within(newDialog).getByRole("heading", { name: "Discounts & Refund" });
    const discountsSection = discountsHeading.parentElement ?? newDialog;
    const sectionHeadings = [
      grossSalesHeading,
      within(newDialog).getByRole("heading", { name: "Collections" }),
      discountsHeading,
      totalsHeading,
      within(newDialog).getByRole("heading", { name: "Calculated Totals" }),
    ];
    for (let index = 1; index < sectionHeadings.length; index += 1) {
      const previousHeading = sectionHeadings[index - 1];
      const currentHeading = sectionHeadings[index];
      if (previousHeading && currentHeading) {
        expect(previousHeading.compareDocumentPosition(currentHeading) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      }
    }
    const seniorInput = within(discountsSection).getByLabelText("Senior");
    const seniorRow = seniorInput.closest("div.grid");
    expect(seniorRow).toHaveClass("grid-cols-2", "md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1.2fr)]");
    expect(within(discountsSection).getByLabelText("Promo").closest("div.grid")).toBe(seniorRow);
    const pwdRow = within(discountsSection).getByLabelText("PWD").closest("div.grid");
    expect(pwdRow).toHaveClass("grid-cols-2", "md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1.2fr)]");
    expect(within(discountsSection).getByRole("button", { name: "Refund" }).closest("div.grid")).toBe(pwdRow);
    const totalDiscountsLabel = within(discountsSection).getByText("Total Discounts", { exact: true });
    const totalDiscountsRow = totalDiscountsLabel.parentElement;
    expect(totalDiscountsRow).toHaveClass("grid-cols-2", "md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1.2fr)]");
    expect(totalDiscountsLabel).toHaveClass("md:col-start-3");
    expect(totalDiscountsLabel).toHaveClass("text-base");
    expect(totalDiscountsRow?.lastElementChild).toHaveClass("text-lg", "font-bold");
    const discountLabels = ["Senior", "Promo", "PWD", "Refund", "Total Discounts"].map(
      (label) => within(discountsSection).getByText(label, { exact: true }),
    );
    for (let index = 1; index < discountLabels.length; index += 1) {
      const previousLabel = discountLabels[index - 1];
      const currentLabel = discountLabels[index];
      if (previousLabel && currentLabel) {
        expect(previousLabel.compareDocumentPosition(currentLabel) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      }
    }
    expect(grossSalesHeading.compareDocumentPosition(grossSalesInput) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    await user.click(grossSalesInput);
    await user.type(grossSalesInput, "1234.5");
    await user.tab();
    expect(grossSalesInput).toHaveValue("1,234.50");
    const fieldLabels = [
      "Cash Tender",
      "Grab Sales",
      "GCash Payment",
      "Senior",
      "PWD",
      "Promo",
      "VAT Sales",
      "VAT Collected",
      "VAT Exempt",
      "Total Number of Pax",
      "Table Count",
    ];
    for (const label of fieldLabels) {
      const field = within(newDialog).getByLabelText(label);
      const row = field.closest("div.grid");
      if (!["Cash Tender", "Grab Sales", "GCash Payment"].includes(label)) {
        expect(row).toHaveClass("grid", "grid-cols-2", "md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1.2fr)]");
      }
    }
    const cashRow = within(newDialog).getByLabelText("Cash Tender").closest("div.grid");
    expect(within(newDialog).getByLabelText("Grab Sales").closest("div.grid")).toBe(cashRow);
    const gcashRow = within(newDialog).getByLabelText("GCash Payment").closest("div.grid");
    const cardRow = within(newDialog).getByRole("button", { name: "Card" }).closest("div.grid");
    expect(cardRow).toBe(gcashRow);
    expect(within(newDialog).getByLabelText("Card payment total").closest("div.grid")).toBe(cardRow);
    const grabSalesInput = within(newDialog).getByLabelText("Grab Sales");
    await user.clear(grabSalesInput);
    await user.type(grabSalesInput, "75.50");
    await user.tab();
    const collectionsSection = within(newDialog).getByRole("heading", { name: "Collections" }).parentElement ?? newDialog;
    const totalCollectionLabel = within(collectionsSection).getByText("Total Collection", { exact: true });
    expect(totalCollectionLabel.parentElement?.lastElementChild).toHaveTextContent("75.50");
    expect(totalCollectionLabel).toHaveClass("md:col-start-3");
    expect(within(newDialog).queryByRole("heading", { name: "Cards" })).not.toBeInTheDocument();
    for (const sectionName of ["Collections", "Discounts & Refund", "Totals"]) {
      const section = within(newDialog).getByRole("heading", { name: sectionName }).parentElement;
      const cards = section?.querySelectorAll("div.rounded-lg.border");
      expect(cards).toHaveLength(1);
      expect(cards?.[0]).toHaveClass("space-y-3", "bg-white", "p-3");
    }
    const calculatedSection = within(newDialog).getByRole("heading", { name: "Calculated Totals" }).parentElement;
    const calculatedCards = calculatedSection?.querySelectorAll("div.rounded-lg.border");
    expect(calculatedCards).toHaveLength(2);
    expect(calculatedCards?.[0]).toHaveTextContent("Gross Receipts");
    expect(calculatedCards?.[0]).toHaveClass("bg-blue-50");
    expect(calculatedCards?.[1]).toHaveTextContent("Net Sales");
    expect(calculatedCards?.[1]).toHaveClass("bg-emerald-50");
    expect(calculatedSection).not.toHaveTextContent("Average Sales per Pax");
    const totalsSection = within(newDialog).getByRole("heading", { name: "Totals" }).parentElement ?? newDialog;
    const vatSalesRow = within(totalsSection).getByLabelText("VAT Sales").closest("div.grid");
    expect(vatSalesRow).toHaveTextContent("Total Number of Pax");
    const vatCollectedRow = within(totalsSection).getByLabelText("VAT Collected").closest("div.grid");
    expect(vatCollectedRow).toHaveTextContent("Table Count");
    const vatExemptRow = within(totalsSection).getByLabelText("VAT Exempt").closest("div.grid");
    expect(vatExemptRow).toHaveTextContent("Average Sales per Pax");
    const averageValue = within(totalsSection).getByText("Average Sales per Pax", { exact: true }).parentElement?.lastElementChild;
    expect(averageValue).not.toHaveTextContent("₱");
    expect(averageValue).toHaveClass("text-sm");
    expect(averageValue).not.toHaveClass("font-bold");
    expect(totalCollectionLabel.closest("div.rounded-lg.border")).toBe(
      within(newDialog).getByRole("button", { name: "Card" }).closest("div.rounded-lg.border"),
    );
    expect(within(newDialog).getByLabelText("Total Number of Pax")).toHaveAttribute("type", "text");
    expect(within(newDialog).getByLabelText("Table Count")).toHaveAttribute("type", "text");

    await user.click(within(newDialog).getByRole("button", { name: "Card" }));
    const cardPaymentDialog = await screen.findByRole("dialog", { name: "Card Payments" });
    const selectorDialog = await screen.findByRole("dialog", { name: "Select Card Type" });
    expect(within(selectorDialog).getByRole("combobox", { name: "Card type" })).toHaveFocus();
    await user.keyboard("{Enter}");
    const cardAmount = within(cardPaymentDialog).getByLabelText("Visa Amount");
    expect(cardAmount).toHaveAttribute("type", "text");
    expect(cardAmount).toHaveFocus();
    expect(cardAmount.closest("section")).toHaveClass("bg-blue-50", "border-blue-200");
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Card Payments" })).not.toBeInTheDocument());
    expect(screen.getByRole("dialog", { name: "New Sales Entry" })).toBeInTheDocument();
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "New Sales Entry" })).not.toBeInTheDocument());
    expect(screen.getByRole("button", { name: "New Entry" })).toHaveFocus();

    await user.click(screen.getByRole("row", { name: "Open sales entry 12/01/2026" }));
    const viewDialog = await screen.findByRole("dialog", { name: "View Sales" });
    expect(within(viewDialog).getByRole("img", { name: "Greenhills logo" })).toBeInTheDocument();
    expect(within(viewDialog).getByText("12/01/2026")).toBeInTheDocument();
    expect(within(viewDialog).getByText(branch.contactNumber)).toBeInTheDocument();
    expect(within(viewDialog).getByRole("button", { name: "Delete" })).toBeInTheDocument();
    expect(within(viewDialog).getByRole("button", { name: "Cancel" })).toBeInTheDocument();
    expect(within(viewDialog).getByRole("button", { name: "Edit" })).toBeInTheDocument();
    await user.click(within(viewDialog).getByRole("button", { name: "Edit" }));
    const editDialog = await screen.findByRole("dialog", { name: "Edit Sales Entry" });
    expect(within(editDialog).getByRole("img", { name: "Greenhills logo" })).toBeInTheDocument();
    expect(within(editDialog).getByLabelText("Sales Date")).toHaveValue("2026-12-01");
    expect(within(editDialog).getByRole("button", { name: "Update" })).toBeInTheDocument();
    expect(within(editDialog).getByRole("button", { name: "Delete" })).toBeInTheDocument();
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Edit Sales Entry" })).not.toBeInTheDocument());
    expect(screen.getByRole("dialog", { name: "View Sales" })).toBeInTheDocument();
    await user.click(within(screen.getByRole("dialog", { name: "View Sales" })).getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    const entryRow = screen.getByRole("row", { name: "Open sales entry 12/01/2026" });
    expect(entryRow).toHaveFocus();
    await user.keyboard("{Enter}");
    const keyboardOpenedView = await screen.findByRole("dialog", { name: "View Sales" });
    await user.click(within(keyboardOpenedView).getByRole("button", { name: "Close View Sales dialog" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(entryRow).toHaveFocus();
  });

  it("saves the Tip entry and shows it in View Sales and Total Collection", async () => {
    const user = userEvent.setup();
    const posted: { body: Record<string, unknown> | null } = { body: null };
    const fetchMock = vi.fn().mockImplementation((input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(String(input), "http://localhost");
      if (url.pathname === "/api/sales-entry" && init?.method === "POST") {
        posted.body = JSON.parse(String(init.body)) as Record<string, unknown>;
        return Promise.resolve({ ok: true, json: async () => ({}) });
      }
      return Promise.resolve({
        ok: true,
        json: async () => ({
          branches: [branch],
          cardTypes: [{ id: 1, name: "Visa" }],
          entries: url.searchParams.has("branch") ? [{ ...entry, tip: 25 }] : [],
          analyticsEntries: url.searchParams.has("analyticsFrom") ? [{ ...entry, tip: 25 }] : [],
          canDeleteCardTypes: false,
        }),
      });
    });
    vi.stubGlobal("fetch", fetchMock);
    await openBranch(user, fetchMock);

    await user.click(screen.getByRole("button", { name: "New Entry" }));
    const dialog = await screen.findByRole("dialog", { name: "New Sales Entry" });
    const tipInput = within(dialog).getByLabelText("Tip");
    await user.type(tipInput, "25");
    await user.tab();
    expect(tipInput).toHaveValue("25.00");
    await user.click(within(dialog).getByRole("button", { name: "Save Sales Entry" }));
    await waitFor(() => expect(posted.body).not.toBeNull());
    expect(posted.body?.tip).toBe(25);
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "New Sales Entry" })).not.toBeInTheDocument());

    await user.click(screen.getByRole("row", { name: "Open sales entry 12/01/2026" }));
    const viewDialog = await screen.findByRole("dialog", { name: "View Sales" });
    const tipLabel = within(viewDialog).getByText("Tip", { exact: true });
    expect(tipLabel.parentElement).toHaveTextContent("25.00");
    const totalCollectionLabel = within(viewDialog).getByText("Total Collection", { exact: true });
    expect(totalCollectionLabel.parentElement).toHaveTextContent("125.00");
  });
});

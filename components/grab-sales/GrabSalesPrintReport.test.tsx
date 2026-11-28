import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { GrabSaleEntry } from "@/lib/grab-sales";
import { GrabSalesPrintReport, type GrabSalesPrintData } from "./GrabSalesPrintReport";

afterEach(cleanup);

function buildEntry(partial: Partial<GrabSaleEntry>): GrabSaleEntry {
  return {
    id: 1,
    date: "2026-03-05T00:00:00.000Z",
    branch: "Shangri-la",
    numberOfOrders: 12,
    orderValue: 10000,
    merchantPromo: 1000,
    adjustments: 500,
    commission: 1350,
    earnings: 7650,
    totalEarnings: 7150,
    employerId: null,
    ...partial,
  } as GrabSaleEntry;
}

function buildData(overrides: Partial<GrabSalesPrintData> = {}): GrabSalesPrintData {
  return {
    scope: "monthly",
    period: { start: "2026-03-01", end: "2026-03-31" },
    branch: "Shangri-la",
    employerName: "Acme Corp",
    employerAddress: "123 Main St, Quezon City",
    entries: [],
    ...overrides,
  };
}

describe("GrabSalesPrintReport", () => {
  it("renders the header in order: branch, employer address, Period Covered, then the range", () => {
    const { container } = render(<GrabSalesPrintReport data={buildData()} />);
    const meta = Array.from(container.querySelectorAll("header > p"));
    expect(meta.map((node) => node.textContent)).toEqual([
      "Shangri-la",
      "123 Main St, Quezon City",
      "Period Covered",
      "03/01/26 – 03/31/26",
      "March 2026",
    ]);
    expect(screen.getByText("Grab Sales Daily Report")).toBeTruthy();
  });

  it("shows an address fallback when the employer address is missing", () => {
    const { container } = render(<GrabSalesPrintReport data={buildData({ employerAddress: null })} />);
    const texts = Array.from(container.querySelectorAll("header > p")).map((node) => node.textContent);
    expect(texts).toContain("Address not set");
  });

  it("formats printed dates as MM/DD/YY", () => {
    render(<GrabSalesPrintReport data={buildData({ entries: [buildEntry({})] })} />);
    expect(screen.getByText("03/05/26")).toBeTruthy();
  });

  it("renders one row per calendar day of the covered month, with blank days as zeros", () => {
    const { container } = render(
      <GrabSalesPrintReport
        data={buildData({
          period: { start: "2026-03-01", end: "2026-03-31" },
          entries: [buildEntry({})],
        })}
      />,
    );
    const rows = Array.from(container.querySelectorAll("tbody tr"));
    expect(rows.length).toBe(31);
    const march5 = rows[4];
    expect(march5.textContent).toContain("03/05/26");
    expect(march5.textContent).toContain("12");
    expect(march5.textContent).toContain("7,150.00");
    // A blank day (March 6) shows the date with zero values.
    const march6 = rows[5];
    expect(march6.textContent).toContain("03/06/26");
    expect(march6.textContent).toContain("0.00");
  });

  it("renders 29 rows for leap-year February", () => {
    const { container } = render(
      <GrabSalesPrintReport
        data={buildData({ period: { start: "2024-02-01", end: "2024-02-29" }, entries: [] })}
      />,
    );
    expect(container.querySelectorAll("tbody tr").length).toBe(29);
  });

  it("renders 28 rows for non-leap-year February", () => {
    const { container } = render(
      <GrabSalesPrintReport
        data={buildData({ period: { start: "2026-02-01", end: "2026-02-28" }, entries: [] })}
      />,
    );
    expect(container.querySelectorAll("tbody tr").length).toBe(28);
  });

  it("splits the range into one month section per covered month with repeated headers", () => {
    const { container } = render(
      <GrabSalesPrintReport
        data={buildData({
          period: { start: "2026-03-30", end: "2026-04-02" },
          entries: [buildEntry({ date: "2026-03-30" }), buildEntry({ id: 2, date: "2026-04-01" })],
        })}
      />,
    );
    const sections = Array.from(container.querySelectorAll("section.grab-sales-print-month-page"));
    expect(sections.length).toBe(2);
    const [march, april] = sections;
    expect(march.querySelectorAll("tbody tr").length).toBe(2); // Mar 30–31
    expect(april.querySelectorAll("tbody tr").length).toBe(2); // Apr 1–2
    // Each section repeats the report header.
    expect((march.querySelector("header h1")?.textContent ?? "")).toBe("Grab Sales Daily Report");
    expect((april.querySelector("header h1")?.textContent ?? "")).toBe("Grab Sales Daily Report");
    expect(march.textContent).toContain("March 2026");
    expect(april.textContent).toContain("April 2026");
  });

  it("totals each month section separately and puts the grand total in the last footnote", () => {
    const { container } = render(
      <GrabSalesPrintReport
        data={buildData({
          period: { start: "2026-03-30", end: "2026-04-02" },
          entries: [
            buildEntry({ date: "2026-03-30", numberOfOrders: 2, totalEarnings: 100 }),
            buildEntry({ id: 2, date: "2026-04-01", numberOfOrders: 3, totalEarnings: 200 }),
          ],
        })}
      />,
    );
    const sections = Array.from(container.querySelectorAll("section.grab-sales-print-month-page"));
    const marchTotal = sections[0].querySelector("tfoot tr");
    const aprilTotal = sections[1].querySelector("tfoot tr");
    expect(marchTotal?.textContent).toContain("2 orders");
    expect(aprilTotal?.textContent).toContain("3 orders");
    const lastFootnote = sections[1].querySelector("p.grab-sales-print-footnote");
    expect(lastFootnote?.textContent).toContain("Grand total earnings: 300.00");
  });

  it("annual report shows one row per month with month totals instead of daily rows", () => {
    const { container } = render(
      <GrabSalesPrintReport
        data={buildData({
          scope: "yearly",
          period: { start: "2026-03-01", end: "2026-04-30" },
          entries: [
            buildEntry({ date: "2026-03-05", numberOfOrders: 2, totalEarnings: 100 }),
            buildEntry({ id: 2, date: "2026-03-20", numberOfOrders: 3, totalEarnings: 200 }),
            buildEntry({ id: 3, date: "2026-04-10", numberOfOrders: 4, totalEarnings: 400 }),
          ],
        })}
      />,
    );
    const sections = Array.from(container.querySelectorAll("section.grab-sales-print-month-page"));
    expect(sections).toHaveLength(1);
    expect(container.querySelector(".grab-sales-print-period")?.textContent).toBe("March 2026 – April 2026");
    // The date column shows the month label, not day dates.
    expect(container.textContent).toContain("March 2026");
    expect(container.textContent).toContain("April 2026");
    expect(container.textContent).not.toMatch(/\b03\/05\/26\b/);
    // March aggregates its two entries (5 orders / 300.00) on one row.
    const marchBody = sections[0].querySelector("tbody");
    expect(marchBody?.querySelectorAll("tr")).toHaveLength(2);
    expect(marchBody?.textContent).toContain("March 2026");
    expect(marchBody?.textContent).toContain("5");
    expect(marchBody?.textContent).toContain("300.00");
    // April has one entry on its own row.
    const aprilBody = sections[0].querySelectorAll("tbody tr")[1];
    expect(aprilBody?.textContent).toContain("400.00");
    expect(sections[0].querySelector("tfoot")?.textContent).toContain("700.00");
    expect(sections[0].querySelector("h1")?.textContent).toContain("Annual Report");
  });

  it("prints every month of a Jan–Dec annual range even with no entries", () => {
    const { container } = render(<GrabSalesPrintReport data={buildData({
      scope: "yearly",
      period: { start: "2026-01-01", end: "2026-12-31" },
    })} />);
    expect(container.querySelectorAll("section")).toHaveLength(1);
    const rows = container.querySelectorAll("tbody tr");
    expect(rows).toHaveLength(12);
    expect(rows[0].textContent).toContain("January 2026");
    expect(rows[11].textContent).toContain("December 2026");
    expect(container.querySelector(".grab-sales-print-period")?.textContent).toBe("January 2026 – December 2026");
  });

  it("omits the Branch column and centers the # Orders column", () => {
    render(<GrabSalesPrintReport data={buildData({ entries: [buildEntry({})] })} />);
    const headers = Array.from(document.querySelectorAll("thead th"));
    expect(headers.map((node) => node.textContent)).toEqual([
      "Date",
      "# Orders",
      "Order Value",
      "Commission 15%",
      "Merchant Promo",
      "Adjustments",
      "Total Earnings",
    ]);
    const ordersCell = Array.from(document.querySelectorAll("tbody td")).find((node) => node.textContent === "12");
    expect(ordersCell?.className).toContain("grab-sales-print-col-num");
  });

  it("right-aligns the money columns and bolds the Total Earnings column", () => {
    const { container } = render(<GrabSalesPrintReport data={buildData({ entries: [buildEntry({})] })} />);
    const totalCell = Array.from(container.querySelectorAll("tbody td")).find((node) => node.textContent === "7,150.00");
    expect(totalCell?.className).toContain("grab-sales-print-col-money");
    expect(totalCell?.className).toContain("grab-sales-print-col-total");
  });

  it("renders no empty-state cell when the entries are empty", () => {
    render(<GrabSalesPrintReport data={buildData()} />);
    const emptyCell = document.querySelector("td.grab-sales-print-empty");
    expect(emptyCell).toBeNull();
  });

  it("shows the employer name and printed timestamp in the footnote", () => {
    render(<GrabSalesPrintReport data={buildData({ entries: [buildEntry({})] })} />);
    const footnote = document.querySelector("p.grab-sales-print-footnote");
    expect(footnote?.textContent).toContain("Acme Corp");
    expect(footnote?.textContent).toContain("Printed:");
  });

  it("uses a banded-row CSS class on the print table", () => {
    // Banded rows come from the print stylesheet (globals.css):
    // `.grab-sales-print-table tbody tr:nth-child(even)` gets a light gray fill.
    const { container } = render(
      <GrabSalesPrintReport
        data={buildData({ entries: [buildEntry({}), buildEntry({ id: 2 })] })}
      />,
    );
    const table = container.querySelector("table.grab-sales-print-table");
    expect(table).toBeTruthy();
    expect(container.querySelectorAll("tbody tr").length).toBe(31);
  });
});

describe("GrabSalesPrintReport comparison", () => {
  const comparisonData = {
    scope: "yearly" as const,
    period: { start: "2026-03-01", end: "2026-03-31" },
    branchA: "Greenhills",
    branchB: "Shangri-la",
    entries: [
      buildEntry({ branch: "Greenhills", numberOfOrders: 5, orderValue: 5000, commission: 750, earnings: 4250, totalEarnings: 4250, adjustments: 0, merchantPromo: 0 }),
      buildEntry({ id: 2, branch: "Shangri-la", numberOfOrders: 2, orderValue: 2000, commission: 300, earnings: 1700, totalEarnings: 1700, adjustments: 0, merchantPromo: 0 }),
      // Two Technicians: entries belong to neither compared branch and only count in the footnote.
      buildEntry({ id: 3, branch: "Magnolia" }),
    ],
  };

  it("renders the comparison sheet with both branch columns and the metric list", () => {
    const { container } = render(<GrabSalesPrintReport data={comparisonData} />);
    expect(container.querySelector("h1")?.textContent).toBe("Grab Sales Branch Comparison");
    expect(container.querySelector(".grab-sales-print-period")?.textContent).toBe("03/01/2026 – 03/31/2026");
    const headers = Array.from(container.querySelectorAll("thead th")).map((node) => node.textContent);
    expect(headers).toEqual(["Metric", "Greenhills", "Shangri-la", "Difference", "Change"]);
    const rows = Array.from(container.querySelectorAll("tbody tr")).map((row) =>
      Array.from(row.querySelectorAll("td")).map((cell) => cell.textContent),
    );
    const orders = rows.find((row) => row[0] === "# Orders");
    expect(orders).toEqual(["# Orders", "5", "2", "3", "+150.0%"]);
    const totals = rows.find((row) => row[0] === "Total Earnings");
    expect(totals).toEqual(["Total Earnings", "4,250.00", "1,700.00", "2,550.00", "+150.0%"]);
  });

  it("names the leader and the entry count in the footnote", () => {
    render(<GrabSalesPrintReport data={comparisonData} />);
    const footnote = document.querySelector("p.grab-sales-print-footnote")?.textContent ?? "";
    expect(footnote).toContain("Greenhills leads by 2,550.00");
    expect(footnote).toContain("3 entries in the covered period");
    expect(footnote).toContain("Printed:");
  });

  it("reports a tie and an undefined change when a side has no base", () => {
    const { container } = render(
      <GrabSalesPrintReport
        data={{ ...comparisonData, entries: [] }}
      />,
    );
    const footnote = document.querySelector("p.grab-sales-print-footnote")?.textContent ?? "";
    expect(footnote).toContain("have the same total earnings");
    expect(footnote).toContain("No entries recorded from 2026-03-01 to 2026-03-31");
    const changeCells = Array.from(container.querySelectorAll("tbody tr")).map((row) => row.lastElementChild?.textContent);
    expect(changeCells.every((value) => value === "—")).toBe(true);
  });
});

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildSalesEntryAnalyticsSeries,
  formatSalesEntryAnalyticsPeriod,
  formatSalesEntryCompactAmount,
  formatSalesEntryFullAmount,
  getPreviousSalesEntryAnalyticsMonthRange,
  getSalesEntryAnalyticsFallbackRange,
  getSalesEntryAnalyticsGranularity,
  parseSalesEntryAnalyticsDateRange,
  SALES_ENTRY_ANALYTICS_METRICS,
  summarizeSalesEntryAnalytics,
  type SalesEntryAnalyticsMetricKey,
} from "./salesEntryAnalytics";

const branches = [
  { key: "7:greenhills", employerId: 7, name: "Greenhills", address: null, contactNumber: null, logo: null },
  { key: "8:greenhills", employerId: 8, name: "Greenhills", address: null, contactNumber: null, logo: null },
];

function entry(
  employerId: number,
  date: string,
  grossSales: number,
  netSales = grossSales,
): Parameters<typeof buildSalesEntryAnalyticsSeries>[0][number] & { vatSales: number; vatExempt: number } {
  return {
    date,
    employerId,
    branch: "Greenhills",
    grossSales,
    netSales,
    serviceCharge: 0,
    grabSales: 0,
    cards: 0,
    cashTender: 0,
    discounts: 0,
    vatCollected: 0,
    vatSales: 0,
    vatExempt: 0,
  };
}

describe("Sales Entry analytics", () => {
  it("parses an inclusive date range as UTC calendar-day boundaries", () => {
    const result = parseSalesEntryAnalyticsDateRange("2026-12-01", "2026-12-31");

    assert.equal(result.ok, true);
    if (!result.ok || !result.range) return;
    assert.equal(result.range.start.toISOString(), "2026-12-01T00:00:00.000Z");
    assert.equal(result.range.endExclusive.toISOString(), "2027-01-01T00:00:00.000Z");
  });

  it("rejects partial, impossible, and reversed date ranges", () => {
    assert.deepEqual(parseSalesEntryAnalyticsDateRange("2026-12-01", null), {
      ok: false,
      error: "Select a valid analytics date range",
    });
    assert.equal(parseSalesEntryAnalyticsDateRange("2026-02-30", "2026-03-01").ok, false);
    assert.equal(parseSalesEntryAnalyticsDateRange("2026-12-02", "2026-12-01").ok, false);
  });

  it("limits the metric filter to the requested options and maps Tax to VAT Collected", () => {
    assert.deepEqual(
      SALES_ENTRY_ANALYTICS_METRICS.map((metric) => metric.label),
      ["Gross", "Net", "Service Charge", "Grab", "Cards", "Cash", "Discounts", "Tax"],
    );
    const taxEntry = { ...entry(7, "2026-12-01", 100), vatCollected: 18.75 };
    const series = buildSalesEntryAnalyticsSeries(
      [taxEntry],
      branches,
      ["7:greenhills"],
      "2026-12-01",
      "2026-12-01",
      "vatCollected",
    );

    assert.equal(series[0]?.points[0]?.value, 18.75);
  });

  it("groups cents by branch and date, fills missing dates, and uses the selected metric", () => {
    const metric: SalesEntryAnalyticsMetricKey = "netSales";
    const result = buildSalesEntryAnalyticsSeries(
      [
        entry(7, "2026-12-01", 100, 91.25),
        entry(7, "2026-12-01", 50, 42.1),
        entry(8, "2026-12-02", 300, 250),
        entry(7, "2026-12-04", 600, 500),
      ],
      branches,
      ["7:greenhills"],
      "2026-12-01",
      "2026-12-03",
      metric,
    );

    assert.deepEqual(result, [{
      branch: branches[0],
      points: [
        { date: "2026-12-01", value: 133.35, hasEntry: true },
        { date: "2026-12-02", value: 0, hasEntry: false },
        { date: "2026-12-03", value: 0, hasEntry: false },
      ],
    }]);
  });

  it("summarizes gross, net, receipts, collections, discounts, and average per pax for the selected scope", () => {
    const summaryEntries = [
      { ...entry(7, "2026-12-01", 100, 90), pax: 10, grossReceipts: 95, totalCollection: 80, discounts: 5, averageSalesPerPax: 8, serviceCharge: 12, cards: 30, grabSales: 20, vatSales: 80, vatCollected: 9.6, vatExempt: 10 },
      { ...entry(7, "2026-12-02", 50.5, 40.25), pax: 5, grossReceipts: 48, totalCollection: 39.5, discounts: 2.25, averageSalesPerPax: 7.9, serviceCharge: 6.5, cards: 9.5, grabSales: 0, vatSales: 36, vatCollected: 4.32, vatExempt: 4.25 },
      { ...entry(8, "2026-12-02", 999, 999), pax: 99, grossReceipts: 999, totalCollection: 999, discounts: 0, averageSalesPerPax: 10, serviceCharge: 99, cards: 99, grabSales: 99, vatSales: 99, vatCollected: 99, vatExempt: 99 },
    ];
    const summary = summarizeSalesEntryAnalytics(summaryEntries, branches, ["7:greenhills"], "2026-12-01", "2026-12-02");

    assert.deepEqual(summary, {
      entryCount: 2,
      grossSales: 150.5,
      netSales: 130.25,
      grossReceipts: 143,
      totalCollection: 119.5,
      discounts: 7.25,
      pax: 15,
      averageSalesPerPax: 7.97,
      serviceCharge: 18.5,
      cards: 39.5,
      cash: 0,
      grabSales: 20,
      vatSales: 116,
      vatCollected: 13.92,
      vatExempt: 14.25,
      averageSalesPerDay: 59.75,
      averageSalesPerWeek: 119.5,
      averageSalesPerMonth: 119.5,
    });
    assert.deepEqual(
      summarizeSalesEntryAnalytics(summaryEntries, branches, ["7:greenhills"], "2026-12-05", "2026-12-06"),
      {
        entryCount: 0, grossSales: 0, netSales: 0, grossReceipts: 0, totalCollection: 0, discounts: 0, pax: 0,
        averageSalesPerPax: 0, serviceCharge: 0, cards: 0, cash: 0, grabSales: 0, vatSales: 0, vatCollected: 0,
        vatExempt: 0, averageSalesPerDay: 0, averageSalesPerWeek: 0, averageSalesPerMonth: 0,
      },
    );
  });

  it("averages total collection across the calendar months the range spans", () => {
    const collectionEntry = {
      ...entry(7, "2026-11-20", 0, 0),
      pax: 1,
      grossReceipts: 600,
      totalCollection: 600,
      discounts: 0,
      averageSalesPerPax: 0,
    };
    const twoMonths = summarizeSalesEntryAnalytics([collectionEntry], branches, ["7:greenhills"], "2026-11-20", "2026-12-02");
    assert.equal(twoMonths.averageSalesPerMonth, 300);
    const oneMonth = summarizeSalesEntryAnalytics([collectionEntry], branches, ["7:greenhills"], "2026-11-20", "2026-11-30");
    assert.equal(oneMonth.averageSalesPerMonth, 600);
  });

  it("formats the analytics period label for a month range", () => {
    assert.equal(formatSalesEntryAnalyticsPeriod("2026-12-01", "2026-12-31"), "Dec 2026");
    assert.equal(formatSalesEntryAnalyticsPeriod("2026-11-01", "2026-11-30"), "Nov 2026");
    assert.equal(formatSalesEntryAnalyticsPeriod("2026-12-15", "2026-12-20"), "Dec 2026");
    assert.equal(formatSalesEntryAnalyticsPeriod("2026-12-01", "2027-01-31"), "Dec 2026 – Jan 2027");
    assert.equal(formatSalesEntryAnalyticsPeriod("", "2026-12-31"), "");
  });

  it("abbreviates summary amounts with M/K suffixes and keeps the full amount for tooltips", () => {
    assert.equal(formatSalesEntryCompactAmount(0), "₱ 0.00");
    assert.equal(formatSalesEntryCompactAmount(987.5), "₱ 987.50");
    assert.equal(formatSalesEntryCompactAmount(12_500), "₱ 12.5K");
    assert.equal(formatSalesEntryCompactAmount(999_999), "₱ 1,000.0K");
    assert.equal(formatSalesEntryCompactAmount(1_250_000), "₱ 1.3M");
    assert.equal(formatSalesEntryCompactAmount(2_500_000_000), "₱ 2.5B");
    assert.equal(formatSalesEntryFullAmount(12_500), "₱ 12,500.00");
    assert.equal(formatSalesEntryFullAmount(1_250_000), "₱ 1,250,000.00");
  });

  it("picks day, week, or month granularity from the date range length", () => {
    assert.equal(getSalesEntryAnalyticsGranularity("2026-12-01", "2026-12-31"), "day");
    assert.equal(getSalesEntryAnalyticsGranularity("2026-12-01", "2027-01-11"), "day"); // 42 days
    assert.equal(getSalesEntryAnalyticsGranularity("2026-12-01", "2027-01-12"), "week"); // 43 days
    assert.equal(getSalesEntryAnalyticsGranularity("2026-07-01", "2026-12-31"), "week"); // 6 calendar months
    assert.equal(getSalesEntryAnalyticsGranularity("2026-06-15", "2026-12-31"), "month"); // 7 calendar months
    assert.equal(getSalesEntryAnalyticsGranularity("2026-01-01", "2026-12-31"), "month");
  });

  it("buckets chart series by week (Monday start) and by month", () => {
    const weekly = buildSalesEntryAnalyticsSeries(
      [
        entry(7, "2026-03-02", 10),
        entry(7, "2026-03-04", 20),
        entry(7, "2026-03-09", 30),
      ],
      branches,
      ["7:greenhills"],
      "2026-03-02",
      "2026-03-15",
      "grossSales",
      "week",
    );
    assert.deepEqual(weekly[0]?.points.map((point) => ({ date: point.date, value: point.value, hasEntry: point.hasEntry })), [
      { date: "2026-03-02", value: 30, hasEntry: true },
      { date: "2026-03-09", value: 30, hasEntry: true },
    ]);

    const monthly = buildSalesEntryAnalyticsSeries(
      [entry(7, "2026-01-15", 100), entry(7, "2026-02-10", 50)],
      branches,
      ["7:greenhills"],
      "2026-01-01",
      "2026-02-28",
      "grossSales",
      "month",
    );
    assert.deepEqual(monthly[0]?.points.map((point) => ({ date: point.date, value: point.value })), [
      { date: "2026-01-01", value: 100 },
      { date: "2026-02-01", value: 50 },
    ]);
  });

  it("falls back to the full previous month when the current-month default range has no sales", () => {
    const today = new Date(2026, 11, 26);
    const keys = ["7:greenhills"];

    assert.equal(
      getSalesEntryAnalyticsFallbackRange([entry(7, "2026-12-05", 100)], branches, keys, "2026-12-01", "2026-12-26", today),
      null,
    );
    assert.deepEqual(
      getSalesEntryAnalyticsFallbackRange([entry(8, "2026-12-05", 100)], branches, keys, "2026-12-01", "2026-12-26", today),
      { from: "2026-11-01", to: "2026-11-30" },
    );
    assert.deepEqual(
      getSalesEntryAnalyticsFallbackRange([], branches, keys, "2026-12-01", "2026-12-26", today),
      { from: "2026-11-01", to: "2026-11-30" },
    );
    assert.deepEqual(
      getSalesEntryAnalyticsFallbackRange([], branches, keys, "2026-12-01", "2026-12-31", today),
      { from: "2026-11-01", to: "2026-11-30" },
    );
    assert.equal(
      getSalesEntryAnalyticsFallbackRange([], branches, keys, "2026-10-01", "2026-10-31", today),
      null,
    );
    assert.deepEqual(
      getSalesEntryAnalyticsFallbackRange([], branches, keys, "2027-01-01", "2027-01-15", new Date(2027, 0, 15)),
      { from: "2026-12-01", to: "2026-12-31" },
    );
  });

  it("walks back one full month at a time to the previous month range", () => {
    assert.deepEqual(getPreviousSalesEntryAnalyticsMonthRange("2026-11-01"), { from: "2026-10-01", to: "2026-10-31" });
    assert.deepEqual(getPreviousSalesEntryAnalyticsMonthRange("2027-01-01"), { from: "2026-12-01", to: "2026-12-31" });
    assert.equal(getPreviousSalesEntryAnalyticsMonthRange("bad"), null);
  });
});

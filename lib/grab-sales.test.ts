import assert from "node:assert/strict";
import test from "node:test";
import {
  computeCommission,
  computeEarnings,
  computeNetSales,
  computeTotalEarnings,
  computeGrabSaleMoney,
  buildGrabSaleEntry,
  sumGrabSaleEntries,
  getGrabSaleRefreshFilters,
  normalizeGrabSaleBranch,
  getGrabSaleDuplicateWhere,
  grabSaleBranchCode,
  formatGrabSaleMoney,
  buildGrabSalesDailyRows,
  groupGrabSalesDailyRowsByMonth,
  expandGrabSaleDateRange,
  GRAB_SALES_COMMISSION_RATE,
} from "./grab-sales";

test("commission rate defaults to 15%", () => {
  assert.equal(GRAB_SALES_COMMISSION_RATE, 0.15);
});

test("computes 15% commission from a given base", () => {
  assert.equal(computeCommission(1000), 150);
  assert.equal(computeCommission(100.01), 15); // 15.0015 -> 15
  assert.equal(computeCommission(0), 0);
});

test("computes net sales after the merchant promo deduction", () => {
  assert.equal(computeNetSales(1000, 100), 900);
  assert.equal(computeNetSales(500, 0), 500);
});

test("computes earnings = net sales - commission", () => {
  assert.equal(computeEarnings(900, 135, 0), 765);
  assert.equal(computeEarnings(200, 30, 0), 170);
});

test("computes total earnings = earnings + adjustments", () => {
  assert.equal(computeTotalEarnings(800, 100), 900);
  assert.equal(computeTotalEarnings(160, 0), 160);
});

test("computeGrabSaleMoney returns full breakdown with commission on net sales", () => {
  const result = computeGrabSaleMoney({ orderValue: 1000, merchantPromo: 100, adjustments: 0 });
  assert.equal(result.orderValue, 1000);
  assert.equal(result.commission, 135); // 15% of 900
  assert.equal(result.merchantPromo, 100);
  assert.equal(result.earnings, 765);
  assert.equal(result.adjustments, 0);
  assert.equal(result.totalEarnings, 765);

  const withAdjustments = computeGrabSaleMoney({ orderValue: 1000, merchantPromo: 100, adjustments: 65 });
  assert.equal(withAdjustments.totalEarnings, 830);

  const noPromo = computeGrabSaleMoney({ orderValue: 1000, merchantPromo: 0, adjustments: 100 });
  assert.equal(noPromo.commission, 150);
  assert.equal(noPromo.earnings, 850);
  assert.equal(noPromo.totalEarnings, 950);
});

test("buildGrabSaleEntry normalizes branch to null when absent", () => {
  const entry = buildGrabSaleEntry({
    date: "2026-11-24",
    numberOfOrders: 5,
    orderValue: 1000,
    merchantPromo: 50,
    adjustments: 100,
    branch: null,
  });
  assert.equal(entry.branch, null);
  assert.equal(entry.totalEarnings, 907.5); // net 950, commission 142.50, earnings 807.50, plus 100 adjustments
  assert.equal(entry.numberOfOrders, 5);
});

test("buildGrabSaleEntry keeps provided branch", () => {
  const entry = buildGrabSaleEntry({
    date: "2026-11-24",
    numberOfOrders: 5,
    orderValue: 1000,
    merchantPromo: 50,
    adjustments: 100,
    branch: "Main Branch",
  });
  assert.equal(entry.branch, "Main Branch");
});

test("refresh filters target the saved entry's month, year, and branch", () => {
  assert.deepEqual(
    getGrabSaleRefreshFilters({ date: "2024-03-09", branch: "Greenhills" }),
    { month: 3, year: 2024, branch: "Greenhills" }
  );
  assert.deepEqual(
    getGrabSaleRefreshFilters({ date: "2026-11-24", branch: null }),
    { month: 11, year: 2026, branch: "" }
  );
  assert.deepEqual(
    getGrabSaleRefreshFilters({ date: "2026-11-24", branch: null, employerId: 5 }),
    { month: 11, year: 2026, branch: "", employerId: 5 }
  );
});

test("normalizeGrabSaleBranch treats blank branches as one duplicate scope", () => {
  assert.equal(normalizeGrabSaleBranch("Greenhills "), "Greenhills");
  assert.equal(normalizeGrabSaleBranch("  "), null);
  assert.equal(normalizeGrabSaleBranch(null), null);

  const date = new Date("2026-01-12T00:00:00.000Z");
  assert.deepEqual(getGrabSaleDuplicateWhere(date, " Greenhills "), { date, branch: "Greenhills" });
  assert.deepEqual(getGrabSaleDuplicateWhere(date, null), { date, branch: null });
  assert.deepEqual(getGrabSaleDuplicateWhere(date, "Greenhills", 13), { date, branch: "Greenhills", id: { not: 13 } });
});

test("branch codes abbreviate supported branches and keep unknown names", () => {
  assert.equal(grabSaleBranchCode("Arya 2"), "A2");
  assert.equal(grabSaleBranchCode("Arya 1"), "A1");
  assert.equal(grabSaleBranchCode("Greenhills"), "GH");
  assert.equal(grabSaleBranchCode("Shangri-la"), "AS");
  assert.equal(grabSaleBranchCode("Magnolia"), "AM");
  assert.equal(grabSaleBranchCode("Yasuo"), "YS");
  assert.equal(grabSaleBranchCode("Other"), "Other");
  assert.equal(grabSaleBranchCode(null), null);
  assert.equal(grabSaleBranchCode("  "), null);
});

test("formatGrabSaleMoney groups thousands with two decimals", () => {
  assert.equal(formatGrabSaleMoney(0), "0.00");
  assert.equal(formatGrabSaleMoney(1234.5), "1,234.50");
  assert.equal(formatGrabSaleMoney(1234567.89), "1,234,567.89");
});

test("sumGrabSaleEntries aggregates totals across entries", () => {
  const entries = [
    buildGrabSaleEntry({ date: "2026-11-01", numberOfOrders: 2, orderValue: 1000, merchantPromo: 50, adjustments: 100, branch: null }),
    buildGrabSaleEntry({ date: "2026-11-02", numberOfOrders: 3, orderValue: 2000, merchantPromo: 100, adjustments: 200, branch: null }),
  ];
  const total = sumGrabSaleEntries(entries);
  assert.equal(total.numberOfOrders, 5);
  assert.equal(total.orderValue, 3000);
  assert.equal(total.commission, 427.5); // 15% of (950 + 1900)
  assert.equal(total.merchantPromo, 150);
  assert.equal(total.earnings, 2422.5); // 807.50 + 1615
  assert.equal(total.adjustments, 300);
  assert.equal(total.totalEarnings, 2722.5); // 907.50 + 1815
});

test("maps Grab Sales branches to their Employer branch names", async () => {
  const { getGrabSaleEmployerBranch } = await import("./grab-sales");
  assert.equal(getGrabSaleEmployerBranch("Arya 2"), "Arya 2");
  assert.equal(getGrabSaleEmployerBranch("Arya 1"), "Arya 1");
  assert.equal(getGrabSaleEmployerBranch("Magnolia"), "Arya Magnolia");
  assert.equal(getGrabSaleEmployerBranch("Shangri-la"), "Arya Shangri-la");
  // Greenhills (Persiphila Inc) maps to the "Arya Greenhills" employer branch.
  assert.equal(getGrabSaleEmployerBranch("Greenhills"), "Arya Greenhills");
  // Unknown branch names pass through unchanged; blank stays null.
  assert.equal(getGrabSaleEmployerBranch("Yasuo"), "Yasuo");
  assert.equal(getGrabSaleEmployerBranch(null), null);
  assert.equal(getGrabSaleEmployerBranch("  "), null);
});

test("resolves the print address from the matching Employer branch", async () => {
  const { resolveGrabSalePrintAddress } = await import("./grab-sales");
  const employers = [
    { id: 1, name: "Asiyeh OPC", branches: "Arya 2", longAddress: "Arya 2 full address", shortAddress: "Arya 2 short" },
    { id: 2, name: "Asiyeh OPC", branches: "Arya 1", longAddress: "Arya 1 full address", shortAddress: null },
    { id: 3, name: "Asiyeh OPC", branches: "Arya Magnolia", longAddress: null, shortAddress: "Magnolia short address" },
    { id: 4, name: "Asiyeh OPC", branches: "Arya Shangri-la", longAddress: "Shangri-la full address", shortAddress: "Shangri-la short" },
  ];
  assert.equal(resolveGrabSalePrintAddress("Arya 2", employers), "Arya 2 full address");
  assert.equal(resolveGrabSalePrintAddress("Arya 1", employers), "Arya 1 full address");
  // Falls back to shortAddress when longAddress is blank.
  assert.equal(resolveGrabSalePrintAddress("Magnolia", employers), "Magnolia short address");
  assert.equal(resolveGrabSalePrintAddress("Shangri-la", employers), "Shangri-la full address");
  // Greenhills maps to the "Arya Greenhills" employer branch (Persiphila Inc).
  assert.equal(
    resolveGrabSalePrintAddress("Greenhills", [
      { id: 5, name: "Persiphila Inc", branches: "Arya Greenhills", longAddress: "Arya Greenhills full address", shortAddress: null },
    ]),
    "Arya Greenhills full address",
  );
  // Case/whitespace-insensitive matching.
  assert.equal(resolveGrabSalePrintAddress("  arya 2 ", employers), "Arya 2 full address");
  assert.equal(
    resolveGrabSalePrintAddress("Magnolia", [
      { id: 6, name: "X", branches: "Arya 2, Arya Magnolia", longAddress: "Shared branch address", shortAddress: null },
    ]),
    "Shared branch address",
  );
  // No matching branch or blank address resolves to null.
  assert.equal(resolveGrabSalePrintAddress("Yasuo", employers), null);
  assert.equal(resolveGrabSalePrintAddress(null, employers), null);
  assert.equal(
    resolveGrabSalePrintAddress("Arya 2", [{ id: 9, name: "X", branches: "Arya 2", longAddress: " ", shortAddress: null }]),
    null,
  );
});

test("resolves only the matching Employer branch short address for entry headers", async () => {
  const { resolveGrabSaleBranchShortAddress } = await import("./grab-sales");
  assert.equal(
    resolveGrabSaleBranchShortAddress("Arya 2", [
      {
        id: 1,
        name: "Asiyeh OPC",
        branches: "Arya 2",
        longAddress: "Full address",
        shortAddress: "Short address",
      },
    ]),
    "Short address",
  );
  assert.equal(
    resolveGrabSaleBranchShortAddress("Arya 2", [
      {
        id: 1,
        name: "Asiyeh OPC",
        branches: "Arya 2",
        longAddress: "Full address",
        shortAddress: null,
      },
    ]),
    null,
  );
});

test("expandGrabSaleDateRange covers every day inclusively and rejects invalid ranges", () => {
  assert.deepEqual(expandGrabSaleDateRange("2026-02-01", "2026-02-03"), ["2026-02-01", "2026-02-02", "2026-02-03"]);
  // Leap year February.
  assert.equal(expandGrabSaleDateRange("2024-02-01", "2024-02-29").length, 29);
  assert.equal(expandGrabSaleDateRange("2026-02-01", "2026-02-28").length, 28);
  // Single-day and reversed/invalid ranges.
  assert.deepEqual(expandGrabSaleDateRange("2026-03-05", "2026-03-05"), ["2026-03-05"]);
  assert.deepEqual(expandGrabSaleDateRange("2026-03-05", "2026-03-01"), []);
  assert.deepEqual(expandGrabSaleDateRange("bad", "2026-03-05"), []);
});

test("buildGrabSalesDailyRows expands the range and matches entries by date", () => {
  const entries = [
    { id: 1, date: "2026-03-01T00:00:00.000Z", numberOfOrders: 1, orderValue: 100, commission: 15, merchantPromo: 0, earnings: 85, adjustments: 0, totalEarnings: 85, branch: "Shangri-la" },
    { id: 2, date: "2026-03-03T00:00:00.000Z", numberOfOrders: 2, orderValue: 200, commission: 30, merchantPromo: 0, earnings: 170, adjustments: 0, totalEarnings: 170, branch: "Shangri-la" },
  ] as Parameters<typeof buildGrabSalesDailyRows>[0];
  const rows = buildGrabSalesDailyRows(entries, "2026-03-01", "2026-03-05");
  assert.equal(rows.length, 5);
  assert.equal(rows[0].entry?.id, 1);
  assert.equal(rows[1].entry, null);
  assert.equal(rows[2].entry?.id, 2);
  assert.equal(rows[3].entry, null);
  assert.equal(rows[4].entry, null);
});

test("groupGrabSalesDailyRowsByMonth buckets consecutive rows per calendar month", () => {
  const rows = buildGrabSalesDailyRows([], "2026-03-30", "2026-04-02");
  const sections = groupGrabSalesDailyRowsByMonth(rows);
  assert.equal(sections.length, 2);
  assert.deepEqual(
    sections.map((section) => ({ year: section.year, month: section.month, count: section.rows.length })),
    [
      { year: 2026, month: 3, count: 2 },
      { year: 2026, month: 4, count: 2 },
    ],
  );
});

test("buildGrabSalesComparison splits entries per branch over the inclusive period", async () => {
  const { buildGrabSalesComparison } = await import("./grab-sales");
  const entries = [
    buildGrabSaleEntry({ date: "2026-11-01", numberOfOrders: 2, orderValue: 1000, merchantPromo: 0, adjustments: 0, branch: "Greenhills" }),
    buildGrabSaleEntry({ date: "2026-11-30", numberOfOrders: 1, orderValue: 500, merchantPromo: 0, adjustments: 0, branch: "Greenhills" }),
    buildGrabSaleEntry({ date: "2026-11-15", numberOfOrders: 4, orderValue: 4000, merchantPromo: 0, adjustments: 0, branch: "Shangri-la" }),
    // Outside the compared period: must be ignored on both sides.
    buildGrabSaleEntry({ date: "2026-12-01", numberOfOrders: 9, orderValue: 9000, merchantPromo: 0, adjustments: 0, branch: "Greenhills" }),
  ];

  const row = buildGrabSalesComparison(entries, {
    branchA: "Greenhills",
    branchB: "Shangri-la",
    period: { start: "2026-11-01", end: "2026-11-30" },
  });

  const orders = row.metrics.find((metric) => metric.key === "numberOfOrders");
  assert.equal(orders?.a, 3);
  assert.equal(orders?.b, 4);
  assert.equal(orders?.diff, -1);
  assert.equal(orders?.changePct, -25);

  const orderValue = row.metrics.find((metric) => metric.key === "orderValue");
  assert.equal(orderValue?.a, 1500);
  assert.equal(orderValue?.b, 4000);
  assert.equal(orderValue?.diff, -2500);
  assert.equal(row.totalsA.orderValue, 1500);
  assert.equal(row.totalsB.orderValue, 4000);
});

test("buildGrabSalesComparison treats a blank side as all branches and a zero base as undefined change", async () => {
  const { buildGrabSalesComparison } = await import("./grab-sales");
  const entries = [
    buildGrabSaleEntry({ date: "2026-11-01", numberOfOrders: 1, orderValue: 100, merchantPromo: 0, adjustments: 0, branch: "Greenhills" }),
    buildGrabSaleEntry({ date: "2026-11-02", numberOfOrders: 1, orderValue: 200, merchantPromo: 0, adjustments: 0, branch: "Shangri-la" }),
  ];
  const row = buildGrabSalesComparison(entries, {
    branchA: "",
    branchB: "Magnolia",
    period: { start: "2026-11-01", end: "2026-11-30" },
  });
  const orders = row.metrics.find((metric) => metric.key === "numberOfOrders");
  assert.equal(orders?.a, 2); // all branches
  assert.equal(orders?.b, 0); // no Magnolia entries
  assert.equal(orders?.changePct, null); // dividing by a zero base is undefined
  assert.equal(row.branchA, "");
  assert.equal(row.branchB, "Magnolia");
});

test("buildGrabSalesComparison reports zero differences when both sides are the same branch", async () => {
  const { buildGrabSalesComparison, grabSaleComparisonLabel } = await import("./grab-sales");
  const entries = [
    buildGrabSaleEntry({ date: "2026-11-01", numberOfOrders: 3, orderValue: 900, merchantPromo: 0, adjustments: 0, branch: "Yasuo" }),
  ];
  const row = buildGrabSalesComparison(entries, {
    branchA: "Yasuo",
    branchB: "Yasuo",
    period: { start: "2026-11-01", end: "2026-11-30" },
  });
  assert.ok(row.metrics.every((metric) => metric.diff === 0));
  assert.equal(grabSaleComparisonLabel(""), "All branches");
  assert.equal(grabSaleComparisonLabel("  Yasuo  "), "Yasuo");
});

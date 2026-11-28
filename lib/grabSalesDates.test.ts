import assert from "node:assert/strict";
import { test } from "node:test";
import {
  defaultGrabSalesComparisonView,
  isDateOnly,
  monthLastDay,
  monthRange,
  yearRange,
} from "./grabSalesDates";

test("monthLastDay handles 30- and 31-day months", () => {
  assert.equal(monthLastDay(2026, 1), "2026-01-31");
  assert.equal(monthLastDay(2026, 4), "2026-04-30");
  assert.equal(monthLastDay(2026, 12), "2026-12-31");
});

test("monthLastDay handles February in common and leap years", () => {
  assert.equal(monthLastDay(2026, 2), "2026-02-28");
  assert.equal(monthLastDay(2024, 2), "2024-02-29");
  assert.equal(monthLastDay(2000, 2), "2000-02-29"); // divisible by 400
  assert.equal(monthLastDay(1900, 2), "1900-02-28"); // divisible by 100, not 400
});

test("monthLastDay zero-pads single-digit months", () => {
  assert.equal(monthLastDay(2026, 9), "2026-09-30");
});

test("monthRange spans the whole month", () => {
  assert.deepEqual(monthRange(2026, 2), { start: "2026-02-01", end: "2026-02-28" });
  assert.deepEqual(monthRange(2024, 2), { start: "2024-02-01", end: "2024-02-29" });
});

test("yearRange covers the calendar year", () => {
  assert.deepEqual(yearRange(2026), { start: "2026-01-01", end: "2026-12-31" });
});

test("isDateOnly accepts real dates only", () => {
  assert.equal(isDateOnly("2026-02-28"), true);
  assert.equal(isDateOnly("2024-02-29"), true);
  assert.equal(isDateOnly("2026-02-30"), false);
  assert.equal(isDateOnly("2026-2-8"), false);
  assert.equal(isDateOnly("2026-02-28T00:00:00Z"), false);
  assert.equal(isDateOnly(""), false);
});

test("defaultGrabSalesComparisonView compares the selected branch with the first other", () => {
  const view = defaultGrabSalesComparisonView("Shangri-la", 3, 2026);
  assert.equal(view.branchA, "Shangri-la");
  assert.equal(view.branchB, "Greenhills");
  assert.deepEqual(view.period, { start: "2026-03-01", end: "2026-03-31" });
});

test("defaultGrabSalesComparisonView uses the whole year when no month is given", () => {
  const view = defaultGrabSalesComparisonView("Magnolia", null, 2026);
  assert.equal(view.branchA, "Magnolia");
  assert.deepEqual(view.period, { start: "2026-01-01", end: "2026-12-31" });
});

test("defaultGrabSalesComparisonView falls back when no branch is selected", () => {
  const view = defaultGrabSalesComparisonView("", 1, 2026);
  // Empty branch: both sides fall back to the first known branch.
  assert.equal(view.branchA, "Greenhills");
  assert.equal(view.branchB, "Greenhills");
});

test("defaultGrabSalesComparisonView accepts an explicit branch list", () => {
  const view = defaultGrabSalesComparisonView("B", 6, 2026, ["A", "B", "C"]);
  assert.equal(view.branchA, "B");
  assert.equal(view.branchB, "A");
  assert.deepEqual(view.period, { start: "2026-06-01", end: "2026-06-30" });
});

test("defaultGrabSalesComparisonView survives an empty branch list", () => {
  const view = defaultGrabSalesComparisonView("X", 2, 2026, []);
  assert.equal(typeof view.branchA, "string");
  assert.equal(typeof view.branchB, "string");
  assert.deepEqual(view.period, { start: "2026-02-01", end: "2026-02-28" });
});

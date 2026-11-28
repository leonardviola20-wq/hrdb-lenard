import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { getPreviousCalendarMonth } from "./previousCalendarMonth";

describe("getPreviousCalendarMonth", () => {
  it("returns the preceding month in the same year", () => {
    assert.deepEqual(getPreviousCalendarMonth(11, 2026), { month: 10, year: 2026 });
  });

  it("rolls January back to December of the previous year", () => {
    assert.deepEqual(getPreviousCalendarMonth(1, 2026), { month: 12, year: 2025 });
  });
});

import assert from "node:assert/strict";
import test from "node:test";
import {
  calculateLoanPaymentAnalytics,
  isDateOnly,
  isLoanPaymentAnalytics,
} from "./loanPaymentAnalytics";

test("loan payment analytics filters by employer and groups reports into full calendar years", () => {
  const analytics = calculateLoanPaymentAnalytics([
    { provider: "SSS", employerId: 7, payDate: "2024-12-01", amountPaid: "100.25" },
    { provider: "PAGIBIG", employerId: 7, payDate: "2025-01-31", amountPaid: "50.50" },
    { provider: "SSS", employerId: 7, payDate: "2025-12-01", amountPaid: "200.00" },
    { provider: "SSS", employerId: 8, payDate: "2025-01-15", amountPaid: "999.99" },
    { provider: "PAGIBIG", employerId: 7, payDate: null, amountPaid: "10.00" },
  ], { employerId: 7 });

  assert.deepEqual(analytics.providers.SSS, { amountPaid: "300.25", reportCount: 2 });
  assert.deepEqual(analytics.providers.PAGIBIG, { amountPaid: "50.50", reportCount: 1 });
  assert.deepEqual(analytics.years.map((year) => year.year), [2024, 2025]);
  assert.equal(analytics.years[0].months.length, 12);
  assert.deepEqual(analytics.years[0].months[11].providers.SSS, { amountPaid: "100.25", reportCount: 1 });
  assert.deepEqual(analytics.years[1].months[0].providers.PAGIBIG, { amountPaid: "50.50", reportCount: 1 });
  assert.deepEqual(analytics.years[1].months[11].providers.SSS, { amountPaid: "200.00", reportCount: 1 });
  assert.equal(isLoanPaymentAnalytics(analytics), true);
});

test("loan payment analytics aggregates exact cents across monthly periods", () => {
  const analytics = calculateLoanPaymentAnalytics([
    { provider: "SSS", employerId: 7, payDate: "2026-03-10", amountPaid: "0.10" },
    { provider: "SSS", employerId: 7, payDate: "2026-03-20", amountPaid: "0.20" },
    { provider: "PAGIBIG", employerId: 7, payDate: "2026-04-05", amountPaid: "0.30" },
  ]);

  assert.deepEqual(analytics.providers.SSS, { amountPaid: "0.30", reportCount: 2 });
  assert.deepEqual(analytics.providers.PAGIBIG, { amountPaid: "0.30", reportCount: 1 });
  assert.deepEqual(analytics.years.map((year) => [year.year, year.months[2].providers.SSS.amountPaid]), [
    [2026, "0.30"],
  ]);
});

test("date-only validation rejects impossible dates", () => {
  assert.equal(isDateOnly("2024-02-29"), true);
  assert.equal(isDateOnly("2025-02-29"), false);
  assert.equal(isDateOnly("2025-13-01"), false);
});

test("malformed short years are excluded from loan payment analytics", () => {
  const analytics = calculateLoanPaymentAnalytics([
    { provider: "SSS", employerId: 7, payDate: "0026-12-01", amountPaid: "999.99" },
    { provider: "SSS", employerId: 7, payDate: "2026-12-01", amountPaid: "100.00" },
  ]);

  assert.deepEqual(analytics.providers.SSS, { amountPaid: "100.00", reportCount: 1 });
  assert.deepEqual(analytics.years.map((year) => year.year), [2026]);
});

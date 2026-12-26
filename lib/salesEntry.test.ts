import test from "node:test";
import assert from "node:assert/strict";
import {
  aggregateSalesEntryMetrics,
  calculateSalesEntry,
  getSalesEntryBranches,
  nextSalesEntryDate,
  validateSalesEntryInput,
  type SalesEntryCalculationInput,
} from "./salesEntry";
import { getSalesEntryDuplicateLockKey, getSalesEntryDuplicateWhere } from "./salesEntryPersistence";

const sampleEntry: SalesEntryCalculationInput = {
  grossSales: 1200,
  serviceCharge: 60,
  deliveryCharge: 25.75,
  tip: 0,
  lessVat: 120,
  grossRefund: 10,
  localTax: 3.25,
  seniorDiscount: 50,
  pwdDiscount: 25,
  promoDiscount: 15,
  cashTender: 500,
  grabSales: 150.5,
  cardPayments: [{ cardTypeId: 1, amount: 300 }, { cardTypeId: 2, amount: 100.25 }],
  gcashPayment: 99.75,
  refundItems: [{ id: 1, name: "Grab Food", amount: 40 }],
  vatSales: 700.15,
  vatCollected: 84.03,
  vatExempt: 120.5,
  pax: 4,
};

test("calculates sales-entry totals in integer cents", () => {
  assert.deepEqual(calculateSalesEntry(sampleEntry), {
    discounts: 90,
    netSales: 904.68,
    grossReceipts: 1069,
    cards: 400.25,
    refunds: 40,
    totalCollection: 1150.5,
    averageSalesPerPax: 287.63,
  });
});

test("adds Tip to Total Collection but not to Gross Receipts or Net Sales", () => {
  const totals = calculateSalesEntry({ ...sampleEntry, tip: 50 });
  assert.equal(totals.totalCollection, 1200.5);
  assert.equal(totals.grossReceipts, 1069);
  assert.equal(totals.netSales, 904.68);
  assert.equal(totals.averageSalesPerPax, 300.13);
});

test("aggregates current-scope analytics without floating-point drift", () => {
  const metrics = aggregateSalesEntryMetrics([
    sampleEntry,
    {
      ...sampleEntry,
      grossSales: 0.1,
      deliveryCharge: 0,
      lessVat: 0,
      grossRefund: 0,
      localTax: 0,
      seniorDiscount: 0,
      pwdDiscount: 0,
      promoDiscount: 0,
      cardPayments: [],
      refundItems: [],
      vatSales: 0.1,
      vatCollected: 0,
      vatExempt: 0,
    },
  ]);
  assert.deepEqual(metrics, {
    grossSales: 1200.1,
    netSales: 904.78,
    discounts: 90,
    serviceCharge: 120,
    cards: 400.25,
    promos: 15,
  });
});

test("uses Grab Sales branches and resolves each to its Employer branch", () => {
  assert.deepEqual(getSalesEntryBranches([
    {
      id: 2,
      name: "Employer B",
      branches: "Arya Shangri-la; Arya 1",
      shortAddress: "Address B",
      contactNumber: "222-0100",
      logo: "/employer-b.png",
    },
    {
      id: 1,
      name: "Employer A",
      branches: "Arya Greenhills; Arya 2; Arya Magnolia; Yasuo",
      shortAddress: "Address A",
      contactNumber: "111-0100",
      logo: "/employer-a.png",
    },
  ]), [
    { key: "1:greenhills", employerId: 1, name: "Greenhills", address: "Address A", contactNumber: "111-0100", logo: "/employer-a.png" },
    { key: "2:shangri-la", employerId: 2, name: "Shangri-la", address: "Address B", contactNumber: "222-0100", logo: "/employer-b.png" },
    { key: "2:arya 1", employerId: 2, name: "Arya 1", address: "Address B", contactNumber: "222-0100", logo: "/employer-b.png" },
    { key: "1:arya 2", employerId: 1, name: "Arya 2", address: "Address A", contactNumber: "111-0100", logo: "/employer-a.png" },
    { key: "1:magnolia", employerId: 1, name: "Magnolia", address: "Address A", contactNumber: "111-0100", logo: "/employer-a.png" },
    { key: "1:yasuo", employerId: 1, name: "Yasuo", address: "Address A", contactNumber: "111-0100", logo: "/employer-a.png" },
  ]);
});

test("omits Grab branches without a unique Employer mapping", () => {
  assert.deepEqual(getSalesEntryBranches([
    { id: 1, name: "Employer A", branches: "Arya 2", shortAddress: "Address A", contactNumber: null, logo: null },
    { id: 2, name: "Employer B", branches: "Arya 2", shortAddress: "Address B", contactNumber: null, logo: null },
  ]), []);
});

test("validates sales-entry input and rejects excessive money precision", () => {
  const entry = {
    date: "2026-12-16",
    employerId: 5,
    branch: "North",
    grossSales: "10.25",
    serviceCharge: 0,
    deliveryCharge: 0,
    tip: 2.5,
    lessVat: 0,
    grossRefund: 0,
    localTax: 0,
    seniorDiscount: 0,
    pwdDiscount: 0,
    promoDiscount: 0,
    cashTender: 10.25,
    grabSales: "1.25",
    cardPayments: [],
    gcashPayment: 0,
    refund: 0,
    vatSales: 0,
    vatCollected: 0,
    vatExempt: 0,
    pax: "2",
    tableCount: 1,
  };
  const valid = validateSalesEntryInput(entry);
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.input.grabSales, 1.25);
    assert.equal(valid.input.tip, 2.5);
  }

  const invalid = validateSalesEntryInput({ ...entry, grossSales: 1.001 });
  assert.deepEqual(invalid, {
    ok: false,
    error: "grossSales must be a non-negative amount with up to two decimals",
  });

  test("scopes duplicate Sales Entry checks to a branch and date and excludes the edited entry", () => {
    const scope = { date: "2026-12-16", branch: " Greenhills " };
    assert.equal(getSalesEntryDuplicateLockKey(scope), "2026-12-16|greenhills");
    assert.deepEqual(getSalesEntryDuplicateWhere(scope), {
      branch: { equals: "Greenhills", mode: "insensitive" },
      date: new Date(Date.UTC(2026, 11, 16)),
    });
    assert.deepEqual(getSalesEntryDuplicateWhere(scope, 14), {
      branch: { equals: "Greenhills", mode: "insensitive" },
      date: new Date(Date.UTC(2026, 11, 16)),
      id: { not: 14 },
    });
  });

  const invalidGrossRefund = validateSalesEntryInput({ ...entry, grossRefund: 1.001 });
  assert.deepEqual(invalidGrossRefund, {
    ok: false,
    error: "grossRefund must be a non-negative amount with up to two decimals",
  });

  const invalidGrabSales = validateSalesEntryInput({ ...entry, grabSales: 1.001 });
  assert.deepEqual(invalidGrabSales, {
    ok: false,
    error: "grabSales must be a non-negative amount with up to two decimals",
  });
});

test("nextSalesEntryDate returns the day after the latest entry date", () => {
  assert.equal(nextSalesEntryDate([]), null);
  assert.equal(nextSalesEntryDate(["2026-12-07"]), "2026-12-08");
  assert.equal(nextSalesEntryDate(["2026-12-01", "2026-12-07", "2026-12-03"]), "2026-12-08");
  assert.equal(nextSalesEntryDate(["2026-12-31"]), "2027-01-01");
  assert.equal(nextSalesEntryDate(["2024-02-28"]), "2024-02-29");
  assert.equal(nextSalesEntryDate(["2024-02-29"]), "2024-03-01");
  assert.equal(nextSalesEntryDate(["not-a-date", "2026-12-07"]), "2026-12-08");
});

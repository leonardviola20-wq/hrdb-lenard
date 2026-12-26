import { getGrabSaleEmployersForBranch, GRAB_SALES_BRANCHES } from "./grab-sales";

export type SalesEntryCardPayment = {
  cardTypeId: number;
  amount: number;
  cardName?: string;
};

export type SalesEntryRefundItem = {
  id: number;
  name: string;
  amount: number;
};

export type SalesEntryInput = {
  date: string;
  employerId: number;
  branch: string;
  grossSales: number;
  serviceCharge: number;
  deliveryCharge: number;
  tip: number;
  lessVat: number;
  grossRefund: number;
  localTax: number;
  seniorDiscount: number;
  pwdDiscount: number;
  promoDiscount: number;
  cashTender: number;
  grabSales: number;
  cardPayments: SalesEntryCardPayment[];
  gcashPayment: number;
  refund: number;
  refundItems: SalesEntryRefundItem[];
  vatSales: number;
  vatCollected: number;
  vatExempt: number;
  pax: number;
  tableCount: number;
};

export type SalesEntryCalculationInput = Pick<
  SalesEntryInput,
  | "grossSales"
  | "serviceCharge"
  | "deliveryCharge"
  | "tip"
  | "lessVat"
  | "grossRefund"
  | "localTax"
  | "seniorDiscount"
  | "pwdDiscount"
  | "promoDiscount"
  | "cashTender"
  | "grabSales"
  | "cardPayments"
  | "gcashPayment"
  | "pax"
  | "vatSales"
  | "vatCollected"
  | "vatExempt"
> & { refundItems?: SalesEntryRefundItem[] };

export type SalesEntryCalculations = {
  discounts: number;
  netSales: number;
  grossReceipts: number;
  cards: number;
  refunds: number;
  totalCollection: number;
  averageSalesPerPax: number;
};

export type SalesEntryMetrics = {
  grossSales: number;
  netSales: number;
  discounts: number;
  serviceCharge: number;
  cards: number;
  promos: number;
};

export type SalesEntryEmployer = {
  id: number;
  name: string;
  branches: string | null;
  shortAddress: string | null;
  contactNumber: string | null;
  logo: string | null;
};

export type SalesEntryBranch = {
  key: string;
  employerId: number;
  name: string;
  address: string | null;
  contactNumber: string | null;
  logo: string | null;
};

export type SalesEntryValidationResult =
  | { ok: true; input: SalesEntryInput }
  | { ok: false; error: string };

function toCents(amount: number): number {
  return Math.round(amount * 100);
}

function fromCents(amount: number): number {
  return amount / 100;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseMoney(value: unknown): number | null {
  if (typeof value !== "number" && typeof value !== "string") return null;
  if (typeof value === "string" && !value.trim()) return null;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) return null;
  const cents = Math.round(parsed * 100);
  return Math.abs(parsed * 100 - cents) <= 0.000001 ? fromCents(cents) : null;
}

export function validateSalesEntryInput(body: unknown): SalesEntryValidationResult {
  if (!isRecord(body)) return { ok: false, error: "Invalid sales entry" };
  const date = typeof body.date === "string" ? body.date.trim() : "";
  const branch = typeof body.branch === "string" ? body.branch.trim() : "";
  const employerId = Number(body.employerId);

  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return { ok: false, error: "A valid sales date is required" };
  }
  const parsedDate = new Date(`${date}T00:00:00.000Z`);
  if (Number.isNaN(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== date) {
    return { ok: false, error: "Invalid sales date" };
  }
  if (!Number.isSafeInteger(employerId) || employerId <= 0 || !branch) {
    return { ok: false, error: "Select a valid branch" };
  }

  const moneyFields = [
    "grossSales",
    "serviceCharge",
    "deliveryCharge",
    "tip",
    "lessVat",
    "grossRefund",
    "localTax",
    "seniorDiscount",
    "pwdDiscount",
    "promoDiscount",
    "cashTender",
    "grabSales",
    "gcashPayment",
    "refund",
    "vatSales",
    "vatCollected",
    "vatExempt",
  ] as const;
  const values: Partial<Record<(typeof moneyFields)[number], number>> = {};
  for (const field of moneyFields) {
    const value = parseMoney(body[field]);
    if (value === null) return { ok: false, error: `${field} must be a non-negative amount with up to two decimals` };
    values[field] = value;
  }

  const pax = Number(body.pax);
  const tableCount = Number(body.tableCount);
  if (!Number.isSafeInteger(pax) || pax < 0) {
    return { ok: false, error: "Pax must be a non-negative whole number" };
  }
  if (!Number.isSafeInteger(tableCount) || tableCount < 0) {
    return { ok: false, error: "Table Count must be a non-negative whole number" };
  }
  if (!Array.isArray(body.cardPayments)) {
    return { ok: false, error: "Card collections must be a list" };
  }

  const cardPayments: SalesEntryCardPayment[] = [];
  const cardTypeIds = new Set<number>();
  for (const item of body.cardPayments) {
    if (!isRecord(item)) return { ok: false, error: "Invalid card collection" };
    const cardTypeId = Number(item.cardTypeId);
    const amount = parseMoney(item.amount);
    if (!Number.isSafeInteger(cardTypeId) || cardTypeId <= 0 || amount === null) {
      return { ok: false, error: "Select a card type and enter a valid amount" };
    }
    if (cardTypeIds.has(cardTypeId)) {
      return { ok: false, error: "Each card type can only be entered once" };
    }
    cardTypeIds.add(cardTypeId);
    cardPayments.push({ cardTypeId, amount });
  }

  const rawRefundItems = body.refundItems === undefined ? [] : body.refundItems;
  if (!Array.isArray(rawRefundItems)) {
    return { ok: false, error: "Refunds must be a list" };
  }
  const refundItems: SalesEntryRefundItem[] = [];
  for (const item of rawRefundItems) {
    if (!isRecord(item)) return { ok: false, error: "Invalid refund" };
    const name = typeof item.name === "string" ? item.name.trim() : "";
    const amount = parseMoney(item.amount);
    if (!name || name.length > 80) return { ok: false, error: "Refund name must be between 1 and 80 characters" };
    if (amount === null) return { ok: false, error: "Refund amount must be a non-negative amount with up to two decimals" };
    refundItems.push({ id: refundItems.length + 1, name, amount });
  }

  return {
    ok: true,
    input: {
      date,
      employerId,
      branch,
      grossSales: values.grossSales ?? 0,
      serviceCharge: values.serviceCharge ?? 0,
      deliveryCharge: values.deliveryCharge ?? 0,
      tip: values.tip ?? 0,
      lessVat: values.lessVat ?? 0,
      grossRefund: values.grossRefund ?? 0,
      localTax: values.localTax ?? 0,
      seniorDiscount: values.seniorDiscount ?? 0,
      pwdDiscount: values.pwdDiscount ?? 0,
      promoDiscount: values.promoDiscount ?? 0,
      cashTender: values.cashTender ?? 0,
      grabSales: values.grabSales ?? 0,
      cardPayments,
      gcashPayment: values.gcashPayment ?? 0,
      refund: values.refund ?? 0,
      refundItems,
      vatSales: values.vatSales ?? 0,
      vatCollected: values.vatCollected ?? 0,
      vatExempt: values.vatExempt ?? 0,
      pax,
      tableCount,
    },
  };
}

export function calculateSalesEntry(input: SalesEntryCalculationInput): SalesEntryCalculations {
  const discountsCents =
    toCents(input.seniorDiscount) +
    toCents(input.pwdDiscount) +
    toCents(input.promoDiscount);
  const grossSalesCents = toCents(input.grossSales);
  const lessVatCents = toCents(input.lessVat);
  const serviceChargeCents = toCents(input.serviceCharge);
  const deliveryChargeCents = toCents(input.deliveryCharge);
  const grossRefundCents = toCents(input.grossRefund);
  const localTaxCents = toCents(input.localTax);
  const cardsCents = input.cardPayments.reduce((total, payment) => total + toCents(payment.amount), 0);
  const refundsCents = (input.refundItems ?? []).reduce((total, item) => total + toCents(item.amount), 0);
  const netSalesCents =
    toCents(input.vatSales) +
    toCents(input.vatCollected) +
    toCents(input.vatExempt);
  const totalCollectionCents =
    toCents(input.cashTender) + toCents(input.grabSales) + cardsCents + toCents(input.gcashPayment) + toCents(input.tip);

  return {
    discounts: fromCents(discountsCents),
    netSales: fromCents(netSalesCents),
    grossReceipts: fromCents(
      grossSalesCents +
      serviceChargeCents +
      deliveryChargeCents +
      localTaxCents -
      lessVatCents -
      discountsCents -
      grossRefundCents,
    ),
    cards: fromCents(cardsCents),
    refunds: fromCents(refundsCents),
    totalCollection: fromCents(totalCollectionCents),
    averageSalesPerPax: input.pax > 0
      ? fromCents(Math.round(totalCollectionCents / input.pax))
      : 0,
  };
}

export function aggregateSalesEntryMetrics(
  entries: readonly SalesEntryCalculationInput[],
): SalesEntryMetrics {
  const totals = entries.reduce(
    (result, entry) => {
      const calculated = calculateSalesEntry(entry);
      result.grossSales += toCents(entry.grossSales);
      result.netSales += toCents(calculated.netSales);
      result.discounts += toCents(calculated.discounts);
      result.serviceCharge += toCents(entry.serviceCharge);
      result.cards += toCents(calculated.cards);
      result.promos += toCents(entry.promoDiscount);
      return result;
    },
    { grossSales: 0, netSales: 0, discounts: 0, serviceCharge: 0, cards: 0, promos: 0 },
  );

  return {
    grossSales: fromCents(totals.grossSales),
    netSales: fromCents(totals.netSales),
    discounts: fromCents(totals.discounts),
    serviceCharge: fromCents(totals.serviceCharge),
    cards: fromCents(totals.cards),
    promos: fromCents(totals.promos),
  };
}

export function getSalesEntryBranches(
  employers: readonly SalesEntryEmployer[],
): SalesEntryBranch[] {
  return GRAB_SALES_BRANCHES.flatMap((name) => {
    const matches = getGrabSaleEmployersForBranch(name, employers);
    if (matches.length !== 1) return [];
    const employerId = matches[0]?.id;
    if (employerId === undefined) return [];
    const employer = employers.find((option) => option.id === employerId);
    if (!employer) return [];
    return [{
      key: `${employer.id}:${name.toLocaleLowerCase("en-US")}`,
      employerId: employer.id,
      name,
      address: employer.shortAddress?.trim() || null,
      contactNumber: employer.contactNumber,
      logo: employer.logo,
    }];
  });
}

/**
 * Returns the date-only `YYYY-MM-DD` string for the day after the latest entry
 * date in the branch (the "next day to enter"), or `null` when there are no
 * entries. Date arithmetic uses UTC so it cannot drift with the local timezone.
 */
export function nextSalesEntryDate(entryDates: readonly string[]): string | null {
  let latestMs: number | null = null;
  for (const value of entryDates) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    if (!match) continue;
    const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
    const ms = Date.UTC(year, month - 1, day);
    if (latestMs === null || ms > latestMs) latestMs = ms;
  }
  if (latestMs === null) return null;
  const next = new Date(latestMs + 24 * 60 * 60 * 1000);
  return `${next.getUTCFullYear()}-${String(next.getUTCMonth() + 1).padStart(2, "0")}-${String(next.getUTCDate()).padStart(2, "0")}`;
}

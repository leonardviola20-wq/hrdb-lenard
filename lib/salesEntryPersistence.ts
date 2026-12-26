import { Prisma } from "@prisma/client";
import { calculateSalesEntry, type SalesEntryInput } from "@/lib/salesEntry";

export const salesEntryInclude = {
  employer: { select: { id: true, name: true, shortAddress: true } },
  cardCollections: {
    include: { cardType: { select: { id: true, name: true } } },
    orderBy: { cardType: { name: "asc" } },
  },
  refundItems: { orderBy: { id: "asc" } },
} satisfies Prisma.SalesEntryInclude;

export type SalesEntryWithRelations = Prisma.SalesEntryGetPayload<{
  include: typeof salesEntryInclude;
}>;

type SalesEntryDuplicateScope = Pick<SalesEntryInput, "date" | "branch">;

export function getSalesEntryDuplicateLockKey(input: SalesEntryDuplicateScope) {
  return `${input.date}|${input.branch.trim().toLocaleLowerCase("en-US")}`;
}

export function getSalesEntryDuplicateWhere(input: SalesEntryDuplicateScope, excludeId?: number): Prisma.SalesEntryWhereInput {
  const [year, month, day] = input.date.split("-").map(Number);
  return {
    branch: { equals: input.branch.trim(), mode: "insensitive" },
    date: new Date(Date.UTC(year ?? 0, (month ?? 1) - 1, day ?? 1)),
    ...(excludeId === undefined ? {} : { id: { not: excludeId } }),
  };
}

export function salesEntryFields(input: SalesEntryInput) {
  const [year, month, day] = input.date.split("-").map(Number);
  return {
    date: new Date(Date.UTC(year ?? 0, (month ?? 1) - 1, day ?? 1)),
    employerId: input.employerId,
    branch: input.branch,
    grossSales: new Prisma.Decimal(input.grossSales.toFixed(2)),
    serviceCharge: new Prisma.Decimal(input.serviceCharge.toFixed(2)),
    deliveryCharge: new Prisma.Decimal(input.deliveryCharge.toFixed(2)),
    tip: new Prisma.Decimal(input.tip.toFixed(2)),
    lessVat: new Prisma.Decimal(input.lessVat.toFixed(2)),
    grossRefund: new Prisma.Decimal(input.grossRefund.toFixed(2)),
    localTax: new Prisma.Decimal(input.localTax.toFixed(2)),
    seniorDiscount: new Prisma.Decimal(input.seniorDiscount.toFixed(2)),
    pwdDiscount: new Prisma.Decimal(input.pwdDiscount.toFixed(2)),
    promoDiscount: new Prisma.Decimal(input.promoDiscount.toFixed(2)),
    cashTender: new Prisma.Decimal(input.cashTender.toFixed(2)),
    grabSales: new Prisma.Decimal(input.grabSales.toFixed(2)),
    gcashPayment: new Prisma.Decimal(input.gcashPayment.toFixed(2)),
    refund: new Prisma.Decimal(input.refund.toFixed(2)),
    vatSales: new Prisma.Decimal(input.vatSales.toFixed(2)),
    vatCollected: new Prisma.Decimal(input.vatCollected.toFixed(2)),
    vatExempt: new Prisma.Decimal(input.vatExempt.toFixed(2)),
    pax: input.pax,
    tableCount: input.tableCount,
  };
}

export function salesEntryCardPayments(input: SalesEntryInput) {
  return input.cardPayments.map((payment) => ({
    cardTypeId: payment.cardTypeId,
    amount: new Prisma.Decimal(payment.amount.toFixed(2)),
  }));
}

export function salesEntryRefunds(input: SalesEntryInput) {
  return input.refundItems.map((item) => ({
    name: item.name,
    amount: new Prisma.Decimal(item.amount.toFixed(2)),
  }));
}

export function salesEntryCreateData(input: SalesEntryInput) {
  return {
    ...salesEntryFields(input),
    cardCollections: { create: salesEntryCardPayments(input) },
    refundItems: { create: salesEntryRefunds(input) },
  };
}

export function serializeSalesEntry(entry: SalesEntryWithRelations) {
  const cardPayments = entry.cardCollections.map((payment) => ({
    cardTypeId: payment.cardTypeId,
    cardName: payment.cardType.name,
    amount: Number(payment.amount),
  }));
  const input: SalesEntryInput = {
    date: new Date(entry.date.getTime() + 8 * 60 * 60 * 1000).toISOString().slice(0, 10),
    employerId: entry.employerId ?? 0,
    branch: entry.branch,
    grossSales: Number(entry.grossSales),
    serviceCharge: Number(entry.serviceCharge),
    deliveryCharge: Number(entry.deliveryCharge),
    tip: Number(entry.tip),
    lessVat: Number(entry.lessVat),
    grossRefund: Number(entry.grossRefund),
    localTax: Number(entry.localTax),
    seniorDiscount: Number(entry.seniorDiscount),
    pwdDiscount: Number(entry.pwdDiscount),
    promoDiscount: Number(entry.promoDiscount),
    cashTender: Number(entry.cashTender),
    grabSales: Number(entry.grabSales),
    cardPayments,
    gcashPayment: Number(entry.gcashPayment),
    refund: Number(entry.refund),
    refundItems: entry.refundItems.map((item) => ({
      id: item.id,
      name: item.name,
      amount: Number(item.amount),
    })),
    vatSales: Number(entry.vatSales),
    vatCollected: Number(entry.vatCollected),
    vatExempt: Number(entry.vatExempt),
    pax: entry.pax,
    tableCount: entry.tableCount,
  };
  return {
    id: entry.id,
    ...input,
    employerName: entry.employer?.name ?? "Employer not available",
    address: entry.employer?.shortAddress ?? null,
    ...calculateSalesEntry(input),
  };
}

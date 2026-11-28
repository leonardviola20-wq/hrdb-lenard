import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedSession } from "@/lib/auth";
import {
  computeCommission,
  computeEarnings,
  computeNetSales,
  computeTotalEarnings,
  getGrabSaleDuplicateWhere,
  normalizeGrabSaleBranch,
} from "@/lib/grab-sales";

function toDateOnly(dateString: string): Date {
  const [year, month, day] = dateString.split("-").map((part) => Number(part));
  return new Date(Date.UTC(year ?? 0, (month ?? 1) - 1, day ?? 1));
}

/**
 * Serializes a stored Grab Sale date (midnight PH local, i.e. 16:00Z of the
 * previous day) back to its business date-only value `YYYY-MM-DD`.
 */
function grabSaleDateOnly(date: Date): string {
  const manila = new Date(date.getTime() + 8 * 60 * 60 * 1000);
  return manila.toISOString().slice(0, 10);
}

async function authorizeGrabSales(req: NextRequest): Promise<{ userId: number } | { response: NextResponse }> {
  const session = getAuthenticatedSession(req);
  if (typeof session?.id !== "number") {
    return { response: NextResponse.json({ error: "Not authenticated" }, { status: 401 }) };
  }

  if (session.role !== "ADMIN") {
    const user = await prisma.user.findUnique({
      where: { id: session.id },
      select: { accessiblePages: true },
    });
    if (!user?.accessiblePages.includes("/grab-sales")) {
      return { response: NextResponse.json({ error: "Grab Sales access required" }, { status: 403 }) };
    }
  }

  return { userId: session.id };
}

function serializeGrabSale(entry: {
  id: number;
  date: Date;
  numberOfOrders: number;
  orderValue: unknown;
  commission: unknown;
  merchantPromo: unknown;
  earnings: unknown;
  adjustments: unknown;
  totalEarnings: unknown;
  branch: string | null;
  employerId: number | null;
  applicableMonth: number;
  applicableYear: number;
  createdBy: number | null;
  createdAt: Date;
  updatedAt: Date;
}) {
  return {
    id: entry.id,
    // Dates are date-only business values (stored at midnight PH local time).
    // Serializing the raw timestamptz shifts the day back to 16:00Z of the
    // previous day (UTC+8), which corrupts the print report's date-range
    // filtering (rows on the range edges drop out) and month bucketing (rows
    // land in the previous month). Serialize the date-only value instead.
    date: grabSaleDateOnly(entry.date),
    numberOfOrders: entry.numberOfOrders,
    orderValue: Number(entry.orderValue),
    commission: Number(entry.commission),
    merchantPromo: Number(entry.merchantPromo),
    earnings: Number(entry.earnings),
    adjustments: Number(entry.adjustments),
    totalEarnings: Number(entry.totalEarnings),
    branch: entry.branch,
    employerId: entry.employerId,
    applicableMonth: entry.applicableMonth,
    applicableYear: entry.applicableYear,
    createdBy: entry.createdBy,
    createdAt: entry.createdAt,
    updatedAt: entry.updatedAt,
  };
}

export async function GET(req: NextRequest) {
  const access = await authorizeGrabSales(req);
  if ("response" in access) return access.response;

  const url = new URL(req.url);
  const monthRaw = url.searchParams.get("month");
  const yearRaw = url.searchParams.get("year");
  const branch = url.searchParams.get("branch") ?? "";
  const employerIdRaw = url.searchParams.get("employerId") ?? "";
  const employerId = employerIdRaw ? Number(employerIdRaw) : null;
  const startRaw = url.searchParams.get("start");
  const endRaw = url.searchParams.get("end");

  const where: Record<string, unknown> = {};
  // Branch scoping applies to both the filter path below and the print range path.
  if (branch.trim() !== "") where.branch = branch.trim();
  const start = startRaw && /^\d{4}-\d{2}-\d{2}$/.test(startRaw) ? startRaw : null;
  const end = endRaw && /^\d{4}-\d{2}-\d{2}$/.test(endRaw) ? endRaw : null;
  if (start && end) {
    // Range scope replaces month/year filtering (used by the print report).
    // Rows are stored at midnight PH local (16:00Z of the previous UTC day), so
    // the UTC-day bounds widen to cover the whole business day and the matching
    // rows are re-filtered to the business date range in code.
    const lower = new Date(toDateOnly(start).getTime() - 8 * 60 * 60 * 1000);
    const upper = new Date(toDateOnly(end).getTime() + 16 * 60 * 60 * 1000);
    const [fetched, employers] = await Promise.all([
      prisma.grabSale.findMany({
        where: { ...where, date: { gte: lower, lte: upper } },
        orderBy: [{ date: "asc" }, { id: "asc" }],
      }),
      prisma.employer.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, branches: true, longAddress: true, shortAddress: true } }),
    ]);
    const scoped = fetched.filter((entry) => {
      const key = grabSaleDateOnly(entry.date);
      return key >= start && key <= end;
    });
    return NextResponse.json({
      entries: scoped.map(serializeGrabSale),
      employers,
    });
  }
  if (monthRaw !== null && monthRaw !== "") {
    const month = Number(monthRaw);
    if (Number.isInteger(month) && month >= 1 && month <= 12) where.applicableMonth = month;
  }
  if (yearRaw !== null && yearRaw !== "") {
    const year = Number(yearRaw);
    if (Number.isInteger(year) && year > 0) where.applicableYear = year;
  }
  if (employerId !== null && Number.isInteger(employerId) && employerId > 0) where.employerId = employerId;

  try {
    const [entries, employers] = await Promise.all([
      prisma.grabSale.findMany({
        where,
        orderBy: [{ date: "asc" }, { id: "asc" }],
      }),
      prisma.employer.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, branches: true, longAddress: true, shortAddress: true } }),
    ]);

    return NextResponse.json({
      entries: entries.map(serializeGrabSale),
      employers,
    });
  } catch (error) {
    console.error("Failed to load Grab Sales entries:", error);
    return NextResponse.json(
      { error: "Unable to load sales entries. Check the database connection and migration status." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const access = await authorizeGrabSales(req);
  if ("response" in access) return access.response;

  const body = await req.json().catch(() => null);
  const raw = (body ?? {}) as Record<string, unknown>;

  const date = typeof raw.date === "string" ? raw.date.trim() : "";
  const numberOfOrders =
    typeof raw.numberOfOrders === "number" ? raw.numberOfOrders : Number(raw.numberOfOrders);
  const orderValue = typeof raw.orderValue === "number" ? raw.orderValue : Number(raw.orderValue);
  const merchantPromo =
    typeof raw.merchantPromo === "number" ? raw.merchantPromo : Number(raw.merchantPromo);
  const adjustments = typeof raw.adjustments === "number" ? raw.adjustments : Number(raw.adjustments);
  const branch = typeof raw.branch === "string" ? raw.branch.trim() || null : null;
  const employerId = raw.employerId == null || raw.employerId === "" ? null : Number(raw.employerId);
  if (employerId !== null && (!Number.isInteger(employerId) || employerId <= 0)) {
    return NextResponse.json({ error: "Select a valid employer" }, { status: 400 });
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json({ error: "A valid date is required" }, { status: 400 });
  }
  if (!Number.isFinite(numberOfOrders) || numberOfOrders < 0 || !Number.isInteger(numberOfOrders)) {
    return NextResponse.json({ error: "Number of Orders must be a non-negative integer" }, { status: 400 });
  }
  if (!Number.isFinite(orderValue) || orderValue < 0) {
    return NextResponse.json({ error: "Order Value must be a non-negative number" }, { status: 400 });
  }
  if (!Number.isFinite(merchantPromo) || merchantPromo < 0) {
    return NextResponse.json({ error: "Merchant Promo must be a non-negative number" }, { status: 400 });
  }
  if (!Number.isFinite(adjustments)) {
    return NextResponse.json({ error: "Adjustments must be a number" }, { status: 400 });
  }

  const dateObj = toDateOnly(date);
  if (Number.isNaN(dateObj.getTime()) || dateObj.toISOString().slice(0, 10) !== date) {
    return NextResponse.json({ error: "Invalid date" }, { status: 400 });
  }

  const applicableMonth = dateObj.getUTCMonth() + 1;
  const applicableYear = dateObj.getUTCFullYear();

  const netSales = computeNetSales(orderValue, merchantPromo);
  const commission = computeCommission(netSales);
  const earnings = computeEarnings(netSales, commission, 0);
  const totalEarnings = computeTotalEarnings(earnings, adjustments);

  try {
    const result = await prisma.$transaction(async (transaction) => {
      const duplicateKey = `${date}|${normalizeGrabSaleBranch(branch) ?? ""}`;
      await transaction.$queryRaw`WITH grab_sale_scope_lock AS MATERIALIZED (SELECT pg_advisory_xact_lock(hashtext(${duplicateKey})::bigint)) SELECT TRUE FROM grab_sale_scope_lock`;
      const duplicate = await transaction.grabSale.findFirst({
        where: getGrabSaleDuplicateWhere(dateObj, branch),
        select: { id: true },
      });
      if (duplicate) return { duplicate: true as const };

      const grabSale = await transaction.grabSale.create({
        data: {
          date: dateObj,
          numberOfOrders: Math.trunc(numberOfOrders),
          orderValue,
          commission,
          merchantPromo,
          earnings,
          adjustments,
          totalEarnings,
          branch,
          employerId,
          applicableMonth,
          applicableYear,
          createdBy: access.userId,
        },
      });
      return { duplicate: false as const, grabSale };
    });

    if (result.duplicate) {
      return NextResponse.json(
        { error: "A sales entry already exists for this date and branch." },
        { status: 409 },
      );
    }
    return NextResponse.json({ grabSale: serializeGrabSale(result.grabSale) }, { status: 201 });
  } catch (error) {
    console.error("Failed to save Grab Sales entry:", error);
    return NextResponse.json(
      { error: "Unable to save sales entry. Check the database connection and migration status." },
      { status: 500 }
    );
  }
}

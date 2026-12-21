import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { authorizeSalesEntry, checkSalesEntryWriteRateLimit } from "@/lib/salesEntryAccess";
import { getSalesEntryBranches, validateSalesEntryInput } from "@/lib/salesEntry";
import { parseSalesEntryAnalyticsDateRange } from "@/lib/salesEntryAnalytics";
import {
  getSalesEntryDuplicateLockKey,
  getSalesEntryDuplicateWhere,
  salesEntryInclude,
  salesEntryCreateData,
  serializeSalesEntry,
  type SalesEntryWithRelations,
} from "@/lib/salesEntryPersistence";

function parseMonth(value: string | null) {
  if (!value || !/^\d{4}-(0[1-9]|1[0-2])$/.test(value)) return null;
  const [year, month] = value.split("-").map(Number);
  if (!year || !month) return null;
  return {
    start: new Date(Date.UTC(year, month - 1, 1)),
    end: new Date(Date.UTC(year, month, 1)),
  };
}

export async function GET(request: NextRequest) {
  const access = await authorizeSalesEntry(request);
  if (!access.authorized) return access.response;
  const month = parseMonth(request.nextUrl.searchParams.get("month"));
  if (!month) return NextResponse.json({ error: "Select a valid month" }, { status: 400 });
  const parsedAnalyticsRange = parseSalesEntryAnalyticsDateRange(
    request.nextUrl.searchParams.get("analyticsFrom"),
    request.nextUrl.searchParams.get("analyticsTo"),
  );
  if (!parsedAnalyticsRange.ok) {
    return NextResponse.json({ error: parsedAnalyticsRange.error }, { status: 400 });
  }
  const employerIdRaw = request.nextUrl.searchParams.get("employerId");
  const branch = request.nextUrl.searchParams.get("branch")?.trim() ?? "";
  const employerId = employerIdRaw ? Number(employerIdRaw) : 0;

  try {
    const employers = await prisma.employer.findMany({
      where: { branches: { not: null } },
      select: {
        id: true,
        name: true,
        branches: true,
        shortAddress: true,
        contactNumber: true,
        logo: true,
      },
      orderBy: { name: "asc" },
    });
    const salesEntryBranches = getSalesEntryBranches(employers);
    let analyticsEntriesQuery: Promise<SalesEntryWithRelations[]> = Promise.resolve([]);
    if (parsedAnalyticsRange.range) {
      if (salesEntryBranches.length) {
        analyticsEntriesQuery = prisma.salesEntry.findMany({
          where: {
            date: {
              gte: parsedAnalyticsRange.range.start,
              lt: parsedAnalyticsRange.range.endExclusive,
            },
            OR: salesEntryBranches.map((option) => ({
              employerId: option.employerId,
              branch: option.name,
            })),
          },
          include: salesEntryInclude,
          orderBy: [{ date: "asc" }, { branch: "asc" }, { id: "asc" }],
        });
      }
    } else if (employerId > 0 && branch) {
      analyticsEntriesQuery = prisma.salesEntry.findMany({
        where: { employerId, branch, date: { gte: month.start, lt: month.end } },
        include: salesEntryInclude,
        orderBy: [{ date: "desc" }, { id: "desc" }],
      });
    }
    const [cardTypes, entries, analyticsEntries] = await Promise.all([
      prisma.salesCardType.findMany({ where: { active: true }, orderBy: { name: "asc" } }),
      employerId > 0 && branch
        ? prisma.salesEntry.findMany({
            where: { employerId, branch },
            include: salesEntryInclude,
            orderBy: [{ date: "asc" }, { id: "asc" }],
          })
        : Promise.resolve([]),
      analyticsEntriesQuery,
    ]);
    return NextResponse.json({
      branches: salesEntryBranches,
      cardTypes,
      entries: entries.map(serializeSalesEntry),
      analyticsEntries: analyticsEntries.map(serializeSalesEntry),
      canDeleteCardTypes: access.isAdmin,
    }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("Load Sales Entry data error:", error);
    return NextResponse.json({ error: "Unable to load Sales Entry data" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const access = await authorizeSalesEntry(request);
  if (!access.authorized) return access.response;
  const rateLimitError = checkSalesEntryWriteRateLimit(request, access.userId);
  if (rateLimitError) return rateLimitError;
  const validated = validateSalesEntryInput(await request.json().catch(() => null));
  if (!validated.ok) return NextResponse.json({ error: validated.error }, { status: 400 });

  try {
    const { input } = validated;
    const employer = await prisma.employer.findUnique({
      where: { id: input.employerId },
      select: {
        id: true,
        name: true,
        branches: true,
        shortAddress: true,
        contactNumber: true,
        logo: true,
      },
    });
    const branchExists = employer && getSalesEntryBranches([employer]).some(
      (option) => option.name.toLocaleLowerCase("en-US") === input.branch.toLocaleLowerCase("en-US"),
    );
    if (!employer || !branchExists) {
      return NextResponse.json({ error: "The selected branch is no longer available" }, { status: 400 });
    }
    if (input.cardPayments.length) {
      const activeCards = await prisma.salesCardType.count({
        where: { id: { in: input.cardPayments.map((payment) => payment.cardTypeId) }, active: true },
      });
      if (activeCards !== input.cardPayments.length) {
        return NextResponse.json({ error: "One or more selected card types are unavailable" }, { status: 400 });
      }
    }
    const result = await prisma.$transaction(async (transaction) => {
      const duplicateKey = getSalesEntryDuplicateLockKey(input);
      await transaction.$queryRaw`WITH sales_entry_scope_lock AS MATERIALIZED (SELECT pg_advisory_xact_lock(hashtext(${duplicateKey})::bigint)) SELECT TRUE FROM sales_entry_scope_lock`;
      const duplicate = await transaction.salesEntry.findFirst({
        where: getSalesEntryDuplicateWhere(input),
        select: { id: true },
      });
      if (duplicate) return { duplicate: true as const };

      const entry = await transaction.salesEntry.create({
        data: salesEntryCreateData(input),
        include: salesEntryInclude,
      });
      return { duplicate: false as const, entry };
    });
    if (result.duplicate) {
      return NextResponse.json(
        { error: "A Sales Entry already exists for this branch and date." },
        { status: 409 },
      );
    }
    return NextResponse.json({ entry: serializeSalesEntry(result.entry) }, { status: 201 });
  } catch (error) {
    console.error("Create Sales Entry error:", error);
    return NextResponse.json({ error: "Unable to save Sales Entry" }, { status: 500 });
  }
}

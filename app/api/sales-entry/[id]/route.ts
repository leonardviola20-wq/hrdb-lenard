import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { authorizeSalesEntry, checkSalesEntryWriteRateLimit } from "@/lib/salesEntryAccess";
import { getSalesEntryBranches, validateSalesEntryInput } from "@/lib/salesEntry";
import {
  getSalesEntryDuplicateLockKey,
  getSalesEntryDuplicateWhere,
  salesEntryCardPayments,
  salesEntryFields,
  salesEntryInclude,
  salesEntryRefunds,
  serializeSalesEntry,
} from "@/lib/salesEntryPersistence";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  const access = await authorizeSalesEntry(request);
  if (!access.authorized) return access.response;
  const rateLimitError = checkSalesEntryWriteRateLimit(request, access.userId);
  if (rateLimitError) return rateLimitError;
  const id = Number((await params).id);
  if (!Number.isSafeInteger(id) || id <= 0) return NextResponse.json({ error: "Invalid sales entry" }, { status: 400 });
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
      const existing = await transaction.salesEntry.findUnique({
        where: { id },
        select: { id: true },
      });
      if (!existing) return { missing: true as const };

      const duplicateKey = getSalesEntryDuplicateLockKey(input);
      await transaction.$queryRaw`WITH sales_entry_scope_lock AS MATERIALIZED (SELECT pg_advisory_xact_lock(hashtext(${duplicateKey})::bigint)) SELECT TRUE FROM sales_entry_scope_lock`;
      const duplicate = await transaction.salesEntry.findFirst({
        where: getSalesEntryDuplicateWhere(input, id),
        select: { id: true },
      });
      if (duplicate) return { missing: false as const, duplicate: true as const };

      const entry = await transaction.salesEntry.update({
        where: { id },
        data: {
          ...salesEntryFields(input),
          cardCollections: {
            deleteMany: {},
            create: salesEntryCardPayments(input),
          },
          refundItems: {
            deleteMany: {},
            create: salesEntryRefunds(input),
          },
        },
        include: salesEntryInclude,
      });
      return { missing: false as const, duplicate: false as const, entry };
    });
    if (result.missing) return NextResponse.json({ error: "Sales Entry not found" }, { status: 404 });
    if (result.duplicate) {
      return NextResponse.json(
        { error: "A Sales Entry already exists for this branch and date." },
        { status: 409 },
      );
    }
    return NextResponse.json({ entry: serializeSalesEntry(result.entry) });
  } catch (error) {
    console.error("Update Sales Entry error:", error);
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2025") {
      return NextResponse.json({ error: "Sales Entry not found" }, { status: 404 });
    }
    return NextResponse.json({ error: "Unable to update Sales Entry" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, { params }: RouteContext) {
  const access = await authorizeSalesEntry(request);
  if (!access.authorized) return access.response;
  const rateLimitError = checkSalesEntryWriteRateLimit(request, access.userId);
  if (rateLimitError) return rateLimitError;
  const id = Number((await params).id);
  if (!Number.isSafeInteger(id) || id <= 0) return NextResponse.json({ error: "Invalid sales entry" }, { status: 400 });
  try {
    const deleted = await prisma.salesEntry.deleteMany({ where: { id } });
    if (!deleted.count) return NextResponse.json({ error: "Sales Entry not found" }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Delete Sales Entry error:", error);
    return NextResponse.json({ error: "Unable to delete Sales Entry" }, { status: 500 });
  }
}

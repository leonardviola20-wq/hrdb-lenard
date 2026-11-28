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

async function authorizeGrabSales(req: NextRequest): Promise<{ userId: number } | { response: NextResponse }> {
  const session = getAuthenticatedSession(req);
  if (typeof session?.id !== "number") {
    return { response: NextResponse.json({ error: "Not authenticated" }, { status: 401 }) };
  }
  if (session.role !== "ADMIN") {
    const user = await prisma.user.findUnique({ where: { id: session.id }, select: { accessiblePages: true } });
    if (!user?.accessiblePages.includes("/grab-sales")) {
      return { response: NextResponse.json({ error: "Grab Sales access required" }, { status: 403 }) };
    }
  }
  return { userId: session.id };
}

function toDateOnly(dateString: string): Date {
  const [year, month, day] = dateString.split("-").map(Number);
  return new Date(Date.UTC(year ?? 0, (month ?? 1) - 1, day ?? 1));
}

function validatedEntry(body: Record<string, unknown>) {
  const date = typeof body.date === "string" ? body.date.trim() : "";
  const numberOfOrders = typeof body.numberOfOrders === "number" ? body.numberOfOrders : Number(body.numberOfOrders);
  const orderValue = typeof body.orderValue === "number" ? body.orderValue : Number(body.orderValue);
  const merchantPromo = typeof body.merchantPromo === "number" ? body.merchantPromo : Number(body.merchantPromo);
  const adjustments = typeof body.adjustments === "number" ? body.adjustments : Number(body.adjustments);
  const branch = typeof body.branch === "string" ? body.branch.trim() || null : null;
  const employerId = body.employerId == null || body.employerId === "" ? null : Number(body.employerId);

  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return { error: "A valid date is required" };
  const dateObj = toDateOnly(date);
  if (Number.isNaN(dateObj.getTime()) || dateObj.toISOString().slice(0, 10) !== date) return { error: "Invalid date" };
  if (!Number.isFinite(numberOfOrders) || numberOfOrders < 0 || !Number.isInteger(numberOfOrders)) return { error: "Number of Orders must be a non-negative integer" };
  if (!Number.isFinite(orderValue) || orderValue < 0) return { error: "Order Value must be a non-negative number" };
  if (!Number.isFinite(merchantPromo) || merchantPromo < 0) return { error: "Merchant Promo must be a non-negative number" };
  if (!Number.isFinite(adjustments)) return { error: "Adjustments must be a number" };
  if (employerId !== null && (!Number.isInteger(employerId) || employerId <= 0)) return { error: "Select a valid employer" };

  return {
    data: {
      date: dateObj,
      numberOfOrders: Math.trunc(numberOfOrders),
      orderValue,
      commission: computeCommission(computeNetSales(orderValue, merchantPromo)),
      merchantPromo,
      earnings: computeEarnings(computeNetSales(orderValue, merchantPromo), computeCommission(computeNetSales(orderValue, merchantPromo)), 0),
      adjustments,
      totalEarnings: computeTotalEarnings(computeEarnings(computeNetSales(orderValue, merchantPromo), computeCommission(computeNetSales(orderValue, merchantPromo)), 0), adjustments),
      branch,
      employerId,
      applicableMonth: dateObj.getUTCMonth() + 1,
      applicableYear: dateObj.getUTCFullYear(),
    },
  };
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const access = await authorizeGrabSales(req);
  if ("response" in access) return access.response;
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) return NextResponse.json({ error: "Invalid sales entry" }, { status: 400 });
  const raw = await req.json().catch(() => null) as Record<string, unknown> | null;
  if (!raw) return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  const validated = await validatedEntry(raw);
  if ("error" in validated) return NextResponse.json({ error: validated.error }, { status: 400 });
  try {
    const result = await prisma.$transaction(async (transaction) => {
      const existing = await transaction.grabSale.findUnique({ where: { id }, select: { id: true } });
      if (!existing) return { missing: true as const };

      const duplicateKey = `${validated.data.date.toISOString().slice(0, 10)}|${normalizeGrabSaleBranch(validated.data.branch) ?? ""}`;
      await transaction.$queryRaw`WITH grab_sale_scope_lock AS MATERIALIZED (SELECT pg_advisory_xact_lock(hashtext(${duplicateKey})::bigint)) SELECT TRUE FROM grab_sale_scope_lock`;
      const duplicate = await transaction.grabSale.findFirst({
        where: getGrabSaleDuplicateWhere(validated.data.date, validated.data.branch, id),
        select: { id: true },
      });
      if (duplicate) return { duplicate: true as const };

      const grabSale = await transaction.grabSale.update({ where: { id }, data: validated.data });
      return { missing: false as const, duplicate: false as const, grabSale };
    });
    if (result.missing) return NextResponse.json({ error: "Sales entry not found" }, { status: 404 });
    if (result.duplicate) {
      return NextResponse.json(
        { error: "A sales entry already exists for this date and branch." },
        { status: 409 },
      );
    }
    return NextResponse.json({ grabSale: result.grabSale });
  } catch (error) {
    console.error("Failed to update Grab Sales entry:", error);
    return NextResponse.json({ error: "Unable to update sales entry" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const access = await authorizeGrabSales(req);
  if ("response" in access) return access.response;
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) return NextResponse.json({ error: "Invalid sales entry" }, { status: 400 });
  try {
    const result = await prisma.grabSale.deleteMany({ where: { id } });
    if (result.count === 0) return NextResponse.json({ error: "Sales entry not found" }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Failed to delete Grab Sales entry:", error);
    return NextResponse.json({ error: "Unable to delete sales entry" }, { status: 500 });
  }
}

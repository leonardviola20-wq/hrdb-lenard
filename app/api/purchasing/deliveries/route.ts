import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getAuthenticatedSession } from "@/lib/auth";
import {
  formatPurchasingDeliveryNumber,
  convertPurchasingDeliveryLineToBaseUnits,
  getPurchasingDeliveryCounterDate,
  isPurchasingDeliveryDriver,
  isPurchasingDeliveryDestination,
  isPurchasingDeliveryMethod,
  parsePurchasingDeliveryDate,
  parsePurchasingDeliveryDriverInput,
  parsePurchasingDeliveryLines,
} from "@/lib/purchasingDelivery";
import { prisma } from "@/lib/prisma";

const statuses = ["PENDING", "IN_TRANSIT", "DELIVERED", "CANCELLED"] as const;

function isPrismaError(error: unknown, code: string) {
  return Boolean(error && typeof error === "object" && "code" in error && error.code === code);
}

async function withSerializableRetry<T>(operation: () => Promise<T>) {
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await operation();
    } catch (error) {
      if ((!isPrismaError(error, "P2034") && !isPrismaError(error, "P2002")) || attempt >= 2) throw error;
    }
  }
}

async function requireAccess(request: NextRequest) {
  const session = getAuthenticatedSession(request);
  if (!session) return false;
  if (session.role === "ADMIN") return true;
  if (typeof session.id !== "number") return false;
  const user = await prisma.user.findUnique({ where: { id: session.id }, select: { accessiblePages: true } });
  return Boolean(user?.accessiblePages.includes("/purchasing"));
}

export async function POST(request: NextRequest) {
  if (!(await requireAccess(request))) return NextResponse.json({ error: "Purchasing access required" }, { status: 403 });
  const body = await request.json().catch(() => null) as Record<string, unknown> | null;
  const destinationBranch = typeof body?.destinationBranch === "string" ? body.destinationBranch.trim() : "";
  const deliveryMethod = body?.deliveryMethod;
  const status = body?.status ?? "PENDING";
  const scheduledDate = parsePurchasingDeliveryDate(body?.scheduledDate);
  const notes = typeof body?.notes === "string" ? body.notes.trim() || null : null;
  const parsedLines = parsePurchasingDeliveryLines(body?.items);

  if (!destinationBranch) return NextResponse.json({ error: "Select a destination branch" }, { status: 400 });
  if (!isPurchasingDeliveryDestination(destinationBranch)) {
    return NextResponse.json({ error: "Select one of the approved delivery destinations" }, { status: 400 });
  }
  if (!isPurchasingDeliveryMethod(deliveryMethod)) return NextResponse.json({ error: "Select a valid in-house driver method" }, { status: 400 });
  const parsedDriver = parsePurchasingDeliveryDriverInput(deliveryMethod, body?.driverEmployeeId, body?.courierDetails);
  if (!parsedDriver.ok) return NextResponse.json({ error: parsedDriver.error }, { status: 400 });
  if (!statuses.includes(status as typeof statuses[number])) return NextResponse.json({ error: "Select a valid delivery status" }, { status: 400 });
  if (!scheduledDate) return NextResponse.json({ error: "Select a valid scheduled date" }, { status: 400 });
  if (!parsedLines.ok) return NextResponse.json({ error: parsedLines.error }, { status: 400 });
  const parsedItems = parsedLines.value;

  try {
    const delivery = await withSerializableRetry(() => prisma.$transaction(async (tx) => {
      const baseUnitItems = [];
      let courierDetails = parsedDriver.value.courierDetails;
      if (parsedDriver.value.driverEmployeeId !== null) {
        const employee = await tx.employee.findUnique({
          where: { id: parsedDriver.value.driverEmployeeId },
          select: { firstName: true, middleName: true, lastName: true, position: true, status: true },
        });
        if (!employee || !isPurchasingDeliveryDriver(employee)) throw new Error("INVALID_DRIVER");
        courierDetails = [employee.firstName, employee.middleName, employee.lastName].filter(Boolean).join(" ");
      }

      for (const item of parsedItems) {
        if (item.sourceBranch === destinationBranch) throw new Error("SAME_BRANCH");
        const product = await tx.purchasingProduct.findUnique({ where: { id: item.productId } });
        if (!product) throw new Error("PRODUCT_NOT_FOUND");
        if (product.inventoryArea !== item.sourceInventoryArea) throw new Error("AREA_MISMATCH");
        if (product.catalogOnly || !product.unit || !product.branch) throw new Error("PRODUCT_NOT_CONFIGURED");
        const baseUnitItem = convertPurchasingDeliveryLineToBaseUnits(item, product.unit);
        if (!baseUnitItem) throw new Error("INVALID_QUANTITY_UNIT");
        baseUnitItems.push(baseUnitItem);
        const stock = await tx.purchasingStock.findUnique({ where: { productId_branch: { productId: item.productId, branch: item.sourceBranch } } });
        if (!stock || stock.onHand - stock.reserved < baseUnitItem.quantity) throw new Error("INSUFFICIENT_STOCK");
      }

      const createdAt = new Date();
      const deliveryDate = getPurchasingDeliveryCounterDate(createdAt);
      const counter = await tx.purchasingDeliveryNumberCounter.upsert({
        where: { deliveryDate },
        create: { deliveryDate, lastNumber: 1 },
        update: { lastNumber: { increment: 1 } },
      });
      const created = await tx.purchasingDelivery.create({
        data: {
          deliveryNumber: formatPurchasingDeliveryNumber(createdAt, counter.lastNumber, destinationBranch),
          destinationBranch,
          deliveryMethod,
          courierDetails,
          scheduledDate,
          status: status as "PENDING" | "IN_TRANSIT" | "DELIVERED" | "CANCELLED",
          notes,
          createdAt,
          items: { create: baseUnitItems },
        },
        include: { items: { include: { product: true } } },
      });

      if (deliveryMethod === "IN_HOUSE_DRIVER_MOTORCYCLE" && parsedDriver.value.courierDetails) {
        await tx.purchasingDeliveryDefaults.upsert({
          where: { id: 1 },
          create: { id: 1, motorcycleDriverName: parsedDriver.value.courierDetails },
          update: { motorcycleDriverName: parsedDriver.value.courierDetails },
        });
      }

      if (status !== "CANCELLED") {
        for (const item of baseUnitItems) {
          const stock = await tx.purchasingStock.findUnique({ where: { productId_branch: { productId: item.productId, branch: item.sourceBranch } } });
          if (!stock) throw new Error("SOURCE_STOCK_NOT_FOUND");
          if (status === "PENDING") {
            await tx.purchasingStock.update({ where: { id: stock.id }, data: { reserved: { increment: item.quantity } } });
          } else if (status === "IN_TRANSIT") {
            await tx.purchasingStock.update({ where: { id: stock.id }, data: { onHand: { decrement: item.quantity } } });
          } else if (status === "DELIVERED") {
            await tx.purchasingStock.update({ where: { id: stock.id }, data: { onHand: { decrement: item.quantity } } });
            await tx.purchasingStock.upsert({
              where: { productId_branch: { productId: item.productId, branch: destinationBranch } },
              update: { onHand: { increment: item.quantity } },
              create: { productId: item.productId, branch: destinationBranch, onHand: item.quantity, reserved: 0 },
            });
          }
        }
      }
      return created;
    }, { isolationLevel: "Serializable" }));
    return NextResponse.json({ delivery }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message === "INVALID_DRIVER") return NextResponse.json({ error: "Select an active employee with the Driver position" }, { status: 400 });
    if (error instanceof Error && error.message === "SAME_BRANCH") return NextResponse.json({ error: "Destination branch must differ from the source" }, { status: 400 });
    if (error instanceof Error && error.message === "INSUFFICIENT_STOCK") return NextResponse.json({ error: "Insufficient available stock for one or more items" }, { status: 400 });
    if (error instanceof Error && error.message === "PRODUCT_NOT_FOUND") return NextResponse.json({ error: "One or more products no longer exist" }, { status: 400 });
    if (error instanceof Error && error.message === "AREA_MISMATCH") return NextResponse.json({ error: "A delivery item does not belong to the selected source inventory area" }, { status: 400 });
    if (error instanceof Error && error.message === "PRODUCT_NOT_CONFIGURED") return NextResponse.json({ error: "Configure the product unit and location before adding it to a delivery" }, { status: 400 });
    if (error instanceof Error && error.message === "INVALID_QUANTITY_UNIT") return NextResponse.json({ error: "Quantity must use the product unit, or cases for products measured in pcs" }, { status: 400 });
    if (isPrismaError(error, "P2034")) return NextResponse.json({ error: "Delivery inventory changed while saving. Refresh and try again" }, { status: 409 });
    if (isPrismaError(error, "P2002")) return NextResponse.json({ error: "A delivery number conflict occurred. Please try again" }, { status: 409 });
    console.error("Create purchasing delivery error:", error);
    return NextResponse.json({ error: "Unable to create delivery" }, { status: 500 });
  }
}

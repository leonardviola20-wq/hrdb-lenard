import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getAuthenticatedSession } from "@/lib/auth";
import {
  convertPurchasingDeliveryLineToBaseUnits,
  getPurchasingDeliveryReservationDeltas,
  getPendingPurchasingDeliveryReservationReleases,
  isPendingPurchasingDeliveryDeletable,
  isPurchasingDeliveryDestination,
  isPurchasingDeliveryDriver,
  isPurchasingDeliveryMethod,
  parsePurchasingDeliveryDate,
  parsePurchasingDeliveryDriverInput,
  parsePurchasingDeliveryLines,
} from "@/lib/purchasingDelivery";
import { prisma } from "@/lib/prisma";
import type { PurchasingDeliveryMethod as PrismaPurchasingDeliveryMethod } from "@/prisma/generated/client";

const LEGACY_DELIVERY_METHODS = ["IN_HOUSE_FLEET", "THIRD_PARTY_COURIER", "BRANCH_PICKUP", "DIRECT_SUPPLIER"] as const;
type LegacyDeliveryMethod = typeof LEGACY_DELIVERY_METHODS[number];
type AnyDeliveryMethod = PrismaPurchasingDeliveryMethod;

function isLegacyDeliveryMethod(value: unknown): value is LegacyDeliveryMethod {
  return LEGACY_DELIVERY_METHODS.includes(value as LegacyDeliveryMethod);
}

function isAnyDeliveryMethod(value: unknown): value is AnyDeliveryMethod {
  return isPurchasingDeliveryMethod(value) || isLegacyDeliveryMethod(value);
}

function isPrismaError(error: unknown, code: string) {
  return Boolean(error && typeof error === "object" && "code" in error && error.code === code);
}

async function requireAccess(request: NextRequest) {
  const session = getAuthenticatedSession(request);
  if (!session) return false;
  if (session.role === "ADMIN") return true;
  if (typeof session.id !== "number") return false;
  const user = await prisma.user.findUnique({ where: { id: session.id }, select: { accessiblePages: true } });
  return Boolean(user?.accessiblePages.includes("/purchasing"));
}

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  if (!(await requireAccess(request))) return NextResponse.json({ error: "Purchasing access required" }, { status: 403 });
  const { id: idText } = await context.params;
  const id = Number(idText);
  const body = await request.json().catch(() => null) as { status?: unknown } | null;
  const status = body?.status;
  if (!Number.isInteger(id) || id < 1) return NextResponse.json({ error: "Invalid delivery" }, { status: 400 });
  if (!["PENDING", "IN_TRANSIT", "DELIVERED", "CANCELLED"].includes(status as string)) return NextResponse.json({ error: "Select a valid delivery status" }, { status: 400 });

  try {
    const delivery = await prisma.$transaction(async (tx) => {
      const current = await tx.purchasingDelivery.findUnique({ where: { id }, include: { items: true } });
      if (!current) throw new Error("NOT_FOUND");
      if (current.status === status) return current;

      const nextStatus = status as "PENDING" | "IN_TRANSIT" | "DELIVERED" | "CANCELLED";
      for (const item of current.items) {
        const direct = current.deliveryMethod === "DIRECT_SUPPLIER";
        const source = await tx.purchasingStock.findUnique({ where: { productId_branch: { productId: item.productId, branch: item.sourceBranch } } });

        if (current.status === "PENDING" && nextStatus === "IN_TRANSIT") {
          if (!direct) {
            if (!source || source.reserved < item.quantity) throw new Error("INSUFFICIENT_STOCK");
            await tx.purchasingStock.update({ where: { id: source.id }, data: { reserved: { decrement: item.quantity }, onHand: { decrement: item.quantity } } });
          }
        } else if (current.status === "PENDING" && nextStatus === "DELIVERED") {
          if (!direct) {
            if (!source || source.reserved < item.quantity) throw new Error("INSUFFICIENT_STOCK");
            await tx.purchasingStock.update({ where: { id: source.id }, data: { reserved: { decrement: item.quantity }, onHand: { decrement: item.quantity } } });
          }
          await tx.purchasingStock.upsert({
            where: { productId_branch: { productId: item.productId, branch: current.destinationBranch } },
            update: { onHand: { increment: item.quantity } },
            create: { productId: item.productId, branch: current.destinationBranch, onHand: item.quantity, reserved: 0 },
          });
        } else if (current.status === "PENDING" && nextStatus === "CANCELLED") {
          if (!direct && source) await tx.purchasingStock.update({ where: { id: source.id }, data: { reserved: { decrement: item.quantity } } });
        } else if (current.status === "IN_TRANSIT" && nextStatus === "DELIVERED") {
          await tx.purchasingStock.upsert({
            where: { productId_branch: { productId: item.productId, branch: current.destinationBranch } },
            update: { onHand: { increment: item.quantity } },
            create: { productId: item.productId, branch: current.destinationBranch, onHand: item.quantity, reserved: 0 },
          });
        } else if (current.status === "IN_TRANSIT" && nextStatus === "CANCELLED") {
          if (!direct) {
            await tx.purchasingStock.upsert({
              where: { productId_branch: { productId: item.productId, branch: item.sourceBranch } },
              update: { onHand: { increment: item.quantity } },
              create: { productId: item.productId, branch: item.sourceBranch, onHand: item.quantity, reserved: 0 },
            });
          }
        } else if (current.status === "DELIVERED" && nextStatus === "CANCELLED") {
          await tx.purchasingStock.updateMany({
            where: { productId: item.productId, branch: current.destinationBranch, onHand: { gte: item.quantity } },
            data: { onHand: { decrement: item.quantity } },
          });
          if (!direct) {
            await tx.purchasingStock.upsert({
              where: { productId_branch: { productId: item.productId, branch: item.sourceBranch } },
              update: { onHand: { increment: item.quantity } },
              create: { productId: item.productId, branch: item.sourceBranch, onHand: item.quantity, reserved: 0 },
            });
          }
        } else {
          throw new Error("INVALID_TRANSITION");
        }
      }
      return tx.purchasingDelivery.update({ where: { id }, data: { status: nextStatus }, include: { items: true } });
    }, { isolationLevel: "Serializable" });
    return NextResponse.json({ delivery });
  } catch (error) {
    if (error instanceof Error && error.message === "NOT_FOUND") return NextResponse.json({ error: "Delivery not found" }, { status: 404 });
    if (error instanceof Error && error.message === "INSUFFICIENT_STOCK") return NextResponse.json({ error: "The delivery reservation or source stock is no longer sufficient" }, { status: 400 });
    if (error instanceof Error && error.message === "INVALID_TRANSITION") return NextResponse.json({ error: "That delivery status change is not allowed" }, { status: 400 });
    if (isPrismaError(error, "P2034")) return NextResponse.json({ error: "Delivery changed while updating inventory. Refresh and try again" }, { status: 409 });
    console.error("Update purchasing delivery error:", error);
    return NextResponse.json({ error: "Unable to update delivery" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  if (!(await requireAccess(request))) return NextResponse.json({ error: "Purchasing access required" }, { status: 403 });
  const { id: idText } = await context.params;
  const id = Number(idText);
  if (!Number.isInteger(id) || id < 1) return NextResponse.json({ error: "Invalid delivery" }, { status: 400 });

  try {
    await prisma.$transaction(async (tx) => {
      const current = await tx.purchasingDelivery.findUnique({ where: { id }, include: { items: true } });
      if (!current) throw new Error("NOT_FOUND");
      if (!isPendingPurchasingDeliveryDeletable(current.status)) throw new Error("NOT_PENDING");

      const reservations = current.deliveryMethod === "DIRECT_SUPPLIER"
        ? []
        : await Promise.all(current.items.map((item) => tx.purchasingStock.findUnique({
            where: { productId_branch: { productId: item.productId, branch: item.sourceBranch } },
          })));
      const reservationReleases = getPendingPurchasingDeliveryReservationReleases(
        current.status,
        current.deliveryMethod,
        current.items,
        reservations,
      );
      if (!reservationReleases) throw new Error("RESERVATION_MISMATCH");
      for (const release of reservationReleases) {
        await tx.purchasingStock.update({
          where: { id: release.stockId },
          data: { reserved: { decrement: release.quantity } },
        });
      }

      await tx.purchasingDelivery.delete({ where: { id } });
    }, { isolationLevel: "Serializable" });
    return NextResponse.json({ deleted: true });
  } catch (error) {
    if (error instanceof Error && error.message === "NOT_FOUND") return NextResponse.json({ error: "Delivery not found" }, { status: 404 });
    if (error instanceof Error && error.message === "NOT_PENDING") return NextResponse.json({ error: "Only Pending deliveries can be deleted" }, { status: 409 });
    if (error instanceof Error && error.message === "RESERVATION_MISMATCH") return NextResponse.json({ error: "The delivery reservation is inconsistent; no changes were saved" }, { status: 409 });
    if (isPrismaError(error, "P2034")) return NextResponse.json({ error: "Delivery or inventory changed while deleting. Refresh and try again" }, { status: 409 });
    console.error("Delete purchasing delivery error:", error);
    return NextResponse.json({ error: "Unable to delete delivery" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  if (!(await requireAccess(request))) return NextResponse.json({ error: "Purchasing access required" }, { status: 403 });
  const { id: idText } = await context.params;
  const id = Number(idText);
  const body = await request.json().catch(() => null) as Record<string, unknown> | null;
  if (!Number.isInteger(id) || id < 1) return NextResponse.json({ error: "Invalid delivery" }, { status: 400 });
  if (!body) return NextResponse.json({ error: "Enter valid delivery details" }, { status: 400 });

  const destinationBranch = typeof body.destinationBranch === "string" ? body.destinationBranch.trim() : "";
  const deliveryMethod = body.deliveryMethod;
  const scheduledDate = parsePurchasingDeliveryDate(body.scheduledDate);
  const parsedLines = parsePurchasingDeliveryLines(body.items);
  if (!isPurchasingDeliveryDestination(destinationBranch)) {
    return NextResponse.json({ error: "Select one of the approved delivery destinations" }, { status: 400 });
  }
  if (!isAnyDeliveryMethod(deliveryMethod)) return NextResponse.json({ error: "Select a valid delivery method" }, { status: 400 });
  if (!scheduledDate) return NextResponse.json({ error: "Select a valid scheduled date" }, { status: 400 });
  if (!parsedLines.ok) return NextResponse.json({ error: parsedLines.error }, { status: 400 });
  if (body.notes !== undefined && body.notes !== null && typeof body.notes !== "string") {
    return NextResponse.json({ error: "Enter valid delivery notes" }, { status: 400 });
  }

  const nextDeliveryMethod = deliveryMethod as AnyDeliveryMethod;
  const preserveCurrentDriver = body.preserveCurrentDriver === true;
  const parsedDriver = isPurchasingDeliveryMethod(nextDeliveryMethod) && !preserveCurrentDriver
    ? parsePurchasingDeliveryDriverInput(nextDeliveryMethod, body.driverEmployeeId, body.courierDetails)
    : null;
  if (parsedDriver && !parsedDriver.ok) return NextResponse.json({ error: parsedDriver.error }, { status: 400 });
  if (preserveCurrentDriver && !isPurchasingDeliveryMethod(nextDeliveryMethod)) {
    return NextResponse.json({ error: "The saved driver can only be preserved for a current in-house method" }, { status: 400 });
  }

  try {
    const delivery = await prisma.$transaction(async (tx) => {
      const current = await tx.purchasingDelivery.findUnique({ where: { id }, include: { items: true } });
      if (!current) throw new Error("NOT_FOUND");
      if (current.status !== "PENDING") throw new Error("NOT_PENDING");

      let courierDetails: string | null;
      if (preserveCurrentDriver) {
        const preservedName = typeof body.courierDetails === "string" ? body.courierDetails.trim() : null;
        const hasEmployeeId = body.driverEmployeeId !== undefined && body.driverEmployeeId !== null && body.driverEmployeeId !== "";
        if (
          hasEmployeeId
          || current.deliveryMethod !== nextDeliveryMethod
          || !current.courierDetails
          || preservedName !== current.courierDetails
        ) {
          throw new Error("INVALID_DRIVER");
        }
        courierDetails = current.courierDetails;
      } else if (parsedDriver?.ok) {
        courierDetails = parsedDriver.value.courierDetails;
        if (parsedDriver.value.driverEmployeeId !== null) {
          const employee = await tx.employee.findUnique({
            where: { id: parsedDriver.value.driverEmployeeId },
            select: { firstName: true, middleName: true, lastName: true, position: true, status: true },
          });
          if (!employee || !isPurchasingDeliveryDriver(employee)) throw new Error("INVALID_DRIVER");
          courierDetails = [employee.firstName, employee.middleName, employee.lastName].filter(Boolean).join(" ");
        }
      } else {
        if (current.deliveryMethod !== nextDeliveryMethod) throw new Error("INVALID_METHOD");
        if (body.courierDetails !== undefined && body.courierDetails !== null && typeof body.courierDetails !== "string") {
          throw new Error("INVALID_DRIVER");
        }
        courierDetails = body.courierDetails === undefined
          ? current.courierDetails
          : typeof body.courierDetails === "string" ? body.courierDetails.trim() || null : null;
      }

      const baseUnitItems = [];
      for (const item of parsedLines.value) {
        if (item.sourceBranch === destinationBranch) throw new Error("SAME_BRANCH");
        const product = await tx.purchasingProduct.findUnique({ where: { id: item.productId } });
        if (!product) throw new Error("PRODUCT_NOT_FOUND");
        if (product.inventoryArea !== item.sourceInventoryArea) throw new Error("AREA_MISMATCH");
        if (product.catalogOnly || !product.unit || !product.branch) throw new Error("PRODUCT_NOT_CONFIGURED");
        const baseUnitItem = convertPurchasingDeliveryLineToBaseUnits(item, product.unit);
        if (!baseUnitItem) throw new Error("INVALID_QUANTITY_UNIT");
        baseUnitItems.push(baseUnitItem);
      }

      const reservationDeltas = getPurchasingDeliveryReservationDeltas(
        current.items,
        baseUnitItems,
        current.deliveryMethod !== "DIRECT_SUPPLIER",
        nextDeliveryMethod !== "DIRECT_SUPPLIER",
      );
      for (const { productId, sourceBranch, delta } of reservationDeltas) {
        const stock = await tx.purchasingStock.findUnique({
          where: { productId_branch: { productId, branch: sourceBranch } },
        });
        if (delta > 0) {
          if (!stock || stock.onHand - stock.reserved < delta) throw new Error("INSUFFICIENT_STOCK");
          await tx.purchasingStock.update({ where: { id: stock.id }, data: { reserved: { increment: delta } } });
        } else {
          const quantityToRelease = -delta;
          if (!stock || stock.reserved < quantityToRelease) throw new Error("RESERVATION_MISMATCH");
          await tx.purchasingStock.update({ where: { id: stock.id }, data: { reserved: { decrement: quantityToRelease } } });
        }
      }

      await tx.purchasingDeliveryItem.deleteMany({ where: { deliveryId: id } });
      await tx.purchasingDeliveryItem.createMany({
        data: baseUnitItems.map((item) => ({ ...item, deliveryId: id })),
      });
      const updated = await tx.purchasingDelivery.update({
        where: { id },
        data: {
          destinationBranch,
          deliveryMethod: nextDeliveryMethod,
          courierDetails,
          scheduledDate,
          notes: typeof body.notes === "string" ? body.notes.trim() || null : null,
        },
        include: { items: { include: { product: true } } },
      });
      if (nextDeliveryMethod === "IN_HOUSE_DRIVER_MOTORCYCLE" && courierDetails) {
        await tx.purchasingDeliveryDefaults.upsert({
          where: { id: 1 },
          create: { id: 1, motorcycleDriverName: courierDetails },
          update: { motorcycleDriverName: courierDetails },
        });
      }
      return updated;
    }, { isolationLevel: "Serializable" });
    return NextResponse.json({ delivery });
  } catch (error) {
    if (error instanceof Error && error.message === "NOT_FOUND") return NextResponse.json({ error: "Delivery not found" }, { status: 404 });
    if (error instanceof Error && error.message === "NOT_PENDING") return NextResponse.json({ error: "Only Pending deliveries can be edited" }, { status: 409 });
    if (error instanceof Error && error.message === "INVALID_DRIVER") return NextResponse.json({ error: "Keep the saved driver unchanged or select an active employee with the Driver position" }, { status: 400 });
    if (error instanceof Error && error.message === "INVALID_METHOD") return NextResponse.json({ error: "Select a valid delivery method" }, { status: 400 });
    if (error instanceof Error && error.message === "SAME_BRANCH") return NextResponse.json({ error: "Destination branch must differ from each source" }, { status: 400 });
    if (error instanceof Error && error.message === "INSUFFICIENT_STOCK") return NextResponse.json({ error: "Insufficient available stock for the updated delivery items" }, { status: 400 });
    if (error instanceof Error && error.message === "RESERVATION_MISMATCH") return NextResponse.json({ error: "The existing delivery reservation is inconsistent; no changes were saved" }, { status: 409 });
    if (error instanceof Error && error.message === "PRODUCT_NOT_FOUND") return NextResponse.json({ error: "One or more products no longer exist" }, { status: 400 });
    if (error instanceof Error && error.message === "AREA_MISMATCH") return NextResponse.json({ error: "A delivery item does not belong to the selected source inventory area" }, { status: 400 });
    if (error instanceof Error && error.message === "PRODUCT_NOT_CONFIGURED") return NextResponse.json({ error: "Configure the product unit and location before adding it to a delivery" }, { status: 400 });
    if (error instanceof Error && error.message === "INVALID_QUANTITY_UNIT") return NextResponse.json({ error: "Quantity must use the product unit, or cases for products measured in pcs" }, { status: 400 });
    if (isPrismaError(error, "P2034")) return NextResponse.json({ error: "Delivery or inventory changed while saving. Refresh and try again" }, { status: 409 });
    console.error("Edit purchasing delivery error:", error);
    return NextResponse.json({ error: "Unable to edit delivery" }, { status: 500 });
  }
}

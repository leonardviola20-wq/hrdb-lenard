import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getAuthenticatedSession } from "@/lib/auth";
import { convertPurchasingQuantityToBaseUnits, isPurchasingAssignedLocation, parsePurchasingStockUpdate } from "@/lib/purchasingProductInput";
import { planPurchasingStockUpdate } from "@/lib/purchasingInventory";
import { prisma } from "@/lib/prisma";

async function requireAccess(request: NextRequest) {
  const session = getAuthenticatedSession(request);
  if (!session) return false;
  if (session.role === "ADMIN") return true;
  if (typeof session.id !== "number") return false;
  const user = await prisma.user.findUnique({ where: { id: session.id }, select: { accessiblePages: true } });
  return Boolean(user?.accessiblePages.includes("/purchasing"));
}

function isPrismaError(error: unknown, code: string) {
  return typeof error === "object" && error !== null && "code" in error && error.code === code;
}

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  if (!(await requireAccess(request))) return NextResponse.json({ error: "Purchasing access required" }, { status: 403 });

  const { id: idText } = await context.params;
  const id = Number(idText);
  if (!Number.isInteger(id) || id < 1) return NextResponse.json({ error: "Invalid product" }, { status: 400 });

  const body = await request.json().catch(() => null);
  const parsed = parsePurchasingStockUpdate(body);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

  try {
    const product = await prisma.$transaction(async (tx) => {
      const current = await tx.purchasingProduct.findUnique({
        where: { id },
        include: { category: true, subCategory: true, stocks: true },
      });
      if (!current) throw new Error("PRODUCT_NOT_FOUND");
      if (current.inventoryArea !== "STOCKROOM") throw new Error("PRODUCT_NOT_IN_STOCKROOM");
      if (current.catalogOnly) throw new Error("PRODUCT_NOT_STOCK_MANAGED");
      if (!current.branch || !isPurchasingAssignedLocation(current.branch)) throw new Error("INVALID_ASSIGNED_LOCATION");

      const quantity = convertPurchasingQuantityToBaseUnits(
        parsed.value.quantity,
        parsed.value.quantityUnit,
        current.unit,
      );
      if (quantity === null) throw new Error("INVALID_QUANTITY_UNIT");

      const currentStock = current.stocks.find((stock) => stock.branch === current.branch) ?? null;
      const update = planPurchasingStockUpdate(currentStock, parsed.value.mode, quantity);
      if (!update.ok) throw new Error(`STOCK_${update.reason}`);

      await tx.purchasingStock.upsert({
        where: { productId_branch: { productId: id, branch: current.branch } },
        update: parsed.value.mode === "ADD"
          ? { onHand: { increment: quantity } }
          : { onHand: update.nextOnHand },
        create: {
          productId: id,
          branch: current.branch,
          onHand: update.nextOnHand,
          reserved: 0,
        },
      });

      return tx.purchasingProduct.findUniqueOrThrow({
        where: { id },
        include: { category: true, subCategory: true, stocks: true },
      });
    }, { isolationLevel: "Serializable" });

    return NextResponse.json({ product });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "PRODUCT_NOT_FOUND") return NextResponse.json({ error: "Product not found" }, { status: 404 });
      if (error.message === "PRODUCT_NOT_IN_STOCKROOM") return NextResponse.json({ error: "Only Stockroom products can be updated here" }, { status: 400 });
      if (error.message === "PRODUCT_NOT_STOCK_MANAGED") return NextResponse.json({ error: "Set up this catalog-only product as stock-managed before updating its stock" }, { status: 400 });
      if (error.message === "INVALID_ASSIGNED_LOCATION") return NextResponse.json({ error: "Assign this product to Stockroom or Commissary before updating its stock" }, { status: 400 });
      if (error.message === "INVALID_QUANTITY_UNIT") return NextResponse.json({ error: "Quantity must use the product unit, or cases for products measured in pcs" }, { status: 400 });
      if (error.message === "STOCK_INVALID_STOCK_BALANCE") return NextResponse.json({ error: "Stock has an invalid reserved/on-hand balance and cannot be updated" }, { status: 409 });
      if (error.message === "STOCK_RESERVATION_CONFLICT") return NextResponse.json({ error: "On-hand stock cannot be set below the quantity reserved at this location" }, { status: 400 });
      if (error.message === "STOCK_QUANTITY_OUT_OF_RANGE") return NextResponse.json({ error: "The resulting on-hand quantity exceeds the supported limit" }, { status: 400 });
      if (error.message === "STOCK_INVALID_QUANTITY") return NextResponse.json({ error: "Enter a valid whole-number quantity" }, { status: 400 });
    }
    if (isPrismaError(error, "P2034") || isPrismaError(error, "P2002")) {
      return NextResponse.json({ error: "Stock changed while saving. Refresh and try again" }, { status: 409 });
    }
    console.error("Update purchasing stock error:", error);
    return NextResponse.json({ error: "Unable to update stock" }, { status: 500 });
  }
}

import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getAuthenticatedSession } from "@/lib/auth";
import { convertPurchasingQuantityToBaseUnits, isPurchasingAssignedLocation, isPurchasingQuantityUnit, isPurchasingUnit } from "@/lib/purchasingProductInput";
import { prisma } from "@/lib/prisma";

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
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const sku = typeof body?.sku === "string" ? body.sku.trim().toUpperCase() : "";
  const categoryId = Number(body?.categoryId);
  const subCategoryId = Number(body?.subCategoryId);
  const quantity = Number(body?.quantity);
  const reorderLevel = Number(body?.reorderLevel);
  const unit = typeof body?.unit === "string" ? body.unit.trim() : "";
  const quantityUnit = typeof body?.quantityUnit === "string" ? body.quantityUnit : unit;
  const branch = typeof body?.branch === "string" ? body.branch.trim() : "";
  const inventoryArea = body?.inventoryArea === "COMMISSARY" ? "COMMISSARY" : "STOCKROOM";
  const unitCost = body?.unitCost === "" || body?.unitCost == null ? null : Number(body?.unitCost);

  if (!name || name.length > 150) return NextResponse.json({ error: "Product name must be between 1 and 150 characters" }, { status: 400 });
  if (!sku || sku.length > 80) return NextResponse.json({ error: "A valid SKU is required" }, { status: 400 });
  if (!Number.isInteger(categoryId) || categoryId < 1 || !Number.isInteger(subCategoryId) || subCategoryId < 1) return NextResponse.json({ error: "Select a category and sub-category" }, { status: 400 });
  if (!Number.isInteger(quantity) || quantity < 0) return NextResponse.json({ error: "Initial stock must be zero or greater" }, { status: 400 });
  if (!Number.isInteger(reorderLevel) || reorderLevel < 0) return NextResponse.json({ error: "Reorder level must be zero or greater" }, { status: 400 });
  if (!isPurchasingUnit(unit)) return NextResponse.json({ error: "Select a valid unit of measure" }, { status: 400 });
  if (!isPurchasingQuantityUnit(quantityUnit)) return NextResponse.json({ error: "Select a valid initial stock unit" }, { status: 400 });
  const initialStockInBaseUnits = convertPurchasingQuantityToBaseUnits(quantity, quantityUnit, unit);
  if (initialStockInBaseUnits === null) {
    return NextResponse.json({ error: "Initial stock must use the product unit, or cases for products measured in pcs" }, { status: 400 });
  }
  if (!isPurchasingAssignedLocation(branch)) return NextResponse.json({ error: "Select Stockroom or Commissary as the assigned location" }, { status: 400 });
  if (unitCost !== null && (!Number.isFinite(unitCost) || unitCost < 0)) return NextResponse.json({ error: "Unit cost must be zero or greater" }, { status: 400 });

  try {
    const subCategory = await prisma.purchasingSubCategory.findFirst({
      where: { id: subCategoryId, categoryId, inventoryArea, active: true },
    });
    if (!subCategory) return NextResponse.json({ error: "The sub-category does not belong to the selected category" }, { status: 400 });

    const product = await prisma.$transaction(async (tx) => {
      const created = await tx.purchasingProduct.create({
        data: {
          inventoryArea,
          sku,
          name,
          categoryId,
          subCategoryId,
          unit,
          reorderLevel,
          unitCost: unitCost === null ? null : unitCost.toFixed(2),
          branch,
        },
        include: { category: true, subCategory: true, stocks: true },
      });
      await tx.purchasingStock.create({
        data: { productId: created.id, branch, onHand: initialStockInBaseUnits, reserved: 0 },
      });
      return created;
    });
    return NextResponse.json({ product }, { status: 201 });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
      return NextResponse.json({ error: "That SKU is already in use" }, { status: 409 });
    }
    console.error("Create purchasing product error:", error);
    return NextResponse.json({ error: "Unable to create product" }, { status: 500 });
  }
}

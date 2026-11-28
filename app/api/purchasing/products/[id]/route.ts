import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getAuthenticatedSession } from "@/lib/auth";
import { hasTargetProductNameConflict, isPurchasingAssignedLocation, isValidPurchasingCategoryPair, parsePurchasingProductAction } from "@/lib/purchasingProductInput";
import { getPurchasingProductDeletionBlockReason } from "@/lib/purchasingInventory";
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
  const parsed = parsePurchasingProductAction(body);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

  try {
    const product = await prisma.$transaction(async (tx) => {
      const current = await tx.purchasingProduct.findUnique({
        where: { id },
        include: { category: true, subCategory: true, stocks: true },
      });
      if (!current) throw new Error("PRODUCT_NOT_FOUND");

      if (parsed.value.action === "edit") {
        const input = parsed.value;
        if (input.setupAsManaged && !current.catalogOnly) throw new Error("PRODUCT_ALREADY_CONFIGURED");
        if (current.catalogOnly && !input.setupAsManaged && (input.unit !== null || input.branch !== null)) {
          throw new Error("CATALOG_SETUP_REQUIRED");
        }
        if (!current.catalogOnly && (!input.unit || !input.branch)) throw new Error("UNIT_AND_BRANCH_REQUIRED");

        const [category, subCategory] = await Promise.all([
          tx.purchasingCategory.findFirst({
            where: {
              id: input.categoryId,
              inventoryArea: current.inventoryArea,
              OR: [{ active: true }, { id: current.categoryId }],
            },
          }),
          tx.purchasingSubCategory.findFirst({
            where: {
              id: input.subCategoryId,
              categoryId: input.categoryId,
              inventoryArea: current.inventoryArea,
              OR: [{ active: true }, { id: current.subCategoryId }],
            },
          }),
        ]);
        if (!category || !subCategory || !isValidPurchasingCategoryPair(category, subCategory, current.inventoryArea)) {
          throw new Error("INVALID_PRODUCT_CATEGORY");
        }

        if (input.branch && input.branch !== current.branch && !isPurchasingAssignedLocation(input.branch)) {
          throw new Error("INVALID_PRODUCT_BRANCH");
        }

        const updated = await tx.purchasingProduct.update({
          where: { id },
          data: {
            name: input.name,
            sku: input.sku,
            categoryId: category.id,
            subCategoryId: subCategory.id,
            unit: current.catalogOnly && !input.setupAsManaged ? null : input.unit,
            branch: current.catalogOnly && !input.setupAsManaged ? null : input.branch,
            reorderLevel: input.reorderLevel,
            unitCost: input.unitCost === null ? null : input.unitCost.toFixed(2),
            catalogOnly: current.catalogOnly && !input.setupAsManaged,
          },
          include: { category: true, subCategory: true, stocks: true },
        });

        if (current.catalogOnly && input.setupAsManaged && input.branch) {
          await tx.purchasingStock.upsert({
            where: { productId_branch: { productId: id, branch: input.branch } },
            update: {},
            create: { productId: id, branch: input.branch, onHand: 0, reserved: 0 },
          });
          return tx.purchasingProduct.findUniqueOrThrow({
            where: { id },
            include: { category: true, subCategory: true, stocks: true },
          });
        }
        return updated;
      }

      const input = parsed.value;
      if (input.inventoryArea === current.inventoryArea) throw new Error("PRODUCT_ALREADY_IN_AREA");

      const duplicates = await tx.purchasingProduct.findMany({
        where: {
          inventoryArea: input.inventoryArea,
          name: { equals: current.name, mode: "insensitive" },
        },
        select: { id: true, name: true },
      });
      if (hasTargetProductNameConflict(id, current.name, duplicates)) throw new Error("DUPLICATE_TARGET_NAME");

      const category = input.destinationCategoryId
        ? await tx.purchasingCategory.findFirst({
            where: { id: input.destinationCategoryId, inventoryArea: input.inventoryArea, active: true },
          })
        : await tx.purchasingCategory.upsert({
            where: { inventoryArea_name: { inventoryArea: input.inventoryArea, name: current.category.name } },
            update: { active: true },
            create: {
              inventoryArea: input.inventoryArea,
              name: current.category.name,
              code: current.category.code,
              description: current.category.description,
            },
          });
      if (!category) throw new Error("INVALID_DESTINATION_CATEGORY");

      const subCategory = input.destinationSubCategoryId
        ? await tx.purchasingSubCategory.findFirst({
            where: {
              id: input.destinationSubCategoryId,
              categoryId: category.id,
              inventoryArea: input.inventoryArea,
              active: true,
            },
          })
        : await tx.purchasingSubCategory.upsert({
            where: { categoryId_name: { categoryId: category.id, name: current.subCategory.name } },
            update: { inventoryArea: input.inventoryArea, active: true },
            create: {
              inventoryArea: input.inventoryArea,
              categoryId: category.id,
              name: current.subCategory.name,
              code: current.subCategory.code,
              description: current.subCategory.description,
            },
          });
      if (!subCategory) throw new Error("INVALID_DESTINATION_SUBCATEGORY");
      if (!isValidPurchasingCategoryPair(category, subCategory, input.inventoryArea)) {
        throw new Error("INVALID_DESTINATION_SUBCATEGORY");
      }

      return tx.purchasingProduct.update({
        where: { id },
        data: { inventoryArea: input.inventoryArea, categoryId: category.id, subCategoryId: subCategory.id },
        include: { category: true, subCategory: true, stocks: true },
      });
    });

    return NextResponse.json({ product });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "PRODUCT_NOT_FOUND") return NextResponse.json({ error: "Product not found" }, { status: 404 });
      if (error.message === "DUPLICATE_TARGET_NAME") return NextResponse.json({ error: "A product with this name already exists in the destination area" }, { status: 409 });
      if (error.message === "PRODUCT_ALREADY_IN_AREA") return NextResponse.json({ error: "Product is already assigned to that inventory area" }, { status: 400 });
      if (error.message === "PRODUCT_ALREADY_CONFIGURED") return NextResponse.json({ error: "Only catalog-only products can be set up this way" }, { status: 400 });
      if (error.message === "CATALOG_SETUP_REQUIRED") return NextResponse.json({ error: "Choose the stock-managed setup option before changing its unit or location" }, { status: 400 });
      if (error.message === "UNIT_AND_BRANCH_REQUIRED") return NextResponse.json({ error: "A stock-managed product must have a unit and assigned branch" }, { status: 400 });
      if (error.message === "INVALID_PRODUCT_CATEGORY") return NextResponse.json({ error: "Select a valid category and sub-category in this inventory area" }, { status: 400 });
      if (error.message === "INVALID_PRODUCT_BRANCH") return NextResponse.json({ error: "Select Stockroom or Commissary as the assigned location" }, { status: 400 });
      if (error.message === "INVALID_DESTINATION_CATEGORY") return NextResponse.json({ error: "Select a valid category in the destination area" }, { status: 400 });
      if (error.message === "INVALID_DESTINATION_SUBCATEGORY") return NextResponse.json({ error: "Select a valid sub-category in the destination category" }, { status: 400 });
    }
    if (isPrismaError(error, "P2034")) return NextResponse.json({ error: "Product changed while saving. Refresh and try again" }, { status: 409 });
    if (isPrismaError(error, "P2002")) return NextResponse.json({ error: "That SKU is already in use" }, { status: 409 });
    console.error("Update purchasing product error:", error);
    return NextResponse.json({ error: "Unable to update product" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  if (!(await requireAccess(request))) return NextResponse.json({ error: "Purchasing access required" }, { status: 403 });

  const { id: idText } = await context.params;
  const id = Number(idText);
  if (!Number.isInteger(id) || id < 1) return NextResponse.json({ error: "Invalid product" }, { status: 400 });
  const inventoryArea = request.nextUrl.searchParams.get("inventoryArea");
  if (inventoryArea !== "STOCKROOM" && inventoryArea !== "COMMISSARY") {
    return NextResponse.json({ error: "Select a valid inventory area" }, { status: 400 });
  }

  try {
    const deletedProduct = await prisma.$transaction(async (tx) => {
      const current = await tx.purchasingProduct.findFirst({
        where: { id, inventoryArea },
        select: {
          id: true,
          name: true,
          stocks: { select: { onHand: true, reserved: true } },
          _count: { select: { deliveryItems: true } },
        },
      });
      if (!current) throw new Error("PRODUCT_NOT_FOUND");

      const blockReason = getPurchasingProductDeletionBlockReason(current.stocks, current._count.deliveryItems);
      if (blockReason === "HAS_STOCK") throw new Error("PRODUCT_HAS_STOCK");
      if (blockReason === "HAS_DELIVERY_HISTORY") throw new Error("PRODUCT_HAS_DELIVERY_HISTORY");
      if (blockReason) throw new Error("INVALID_PRODUCT_DELETION_DATA");

      const result = await tx.purchasingProduct.deleteMany({ where: { id, inventoryArea } });
      if (result.count !== 1) throw new Error("PRODUCT_CHANGED");
      return { id: current.id, name: current.name };
    }, { isolationLevel: "Serializable" });

    return NextResponse.json({ product: deletedProduct });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "PRODUCT_NOT_FOUND") return NextResponse.json({ error: "Product not found in the selected inventory area" }, { status: 404 });
      if (error.message === "PRODUCT_HAS_STOCK") return NextResponse.json({ error: "Reduce all on-hand and reserved stock to zero before deleting this product" }, { status: 409 });
      if (error.message === "PRODUCT_HAS_DELIVERY_HISTORY") return NextResponse.json({ error: "Products with delivery history cannot be deleted" }, { status: 409 });
      if (error.message === "INVALID_PRODUCT_DELETION_DATA") return NextResponse.json({ error: "Stock or delivery history data is invalid; refresh and try again" }, { status: 409 });
      if (error.message === "PRODUCT_CHANGED") return NextResponse.json({ error: "Product changed during deletion. Refresh and try again" }, { status: 409 });
    }
    if (isPrismaError(error, "P2003") || isPrismaError(error, "P2034")) {
      return NextResponse.json({ error: "Product or its history changed during deletion. Refresh and try again" }, { status: 409 });
    }
    console.error("Delete purchasing product error:", error);
    return NextResponse.json({ error: "Unable to delete product" }, { status: 500 });
  }
}

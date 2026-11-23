import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getAuthenticatedSession } from "@/lib/auth";
import {
  hasPurchasingCategoryTransferProductConflict,
  parsePurchasingCategoryTransfer,
} from "@/lib/purchasingCategoryInput";
import { prisma } from "@/lib/prisma";

async function requireAccess(request: NextRequest) {
  const session = getAuthenticatedSession(request);
  if (!session) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  if (session.role === "ADMIN") return null;
  if (typeof session.id !== "number") return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  const user = await prisma.user.findUnique({ where: { id: session.id }, select: { accessiblePages: true } });
  return user?.accessiblePages.includes("/purchasing")
    ? null
    : NextResponse.json({ error: "Purchasing access required" }, { status: 403 });
}

function isPrismaError(error: unknown, code: string) {
  return typeof error === "object" && error !== null && "code" in error && error.code === code;
}

export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const denied = await requireAccess(request);
  if (denied) return denied;

  const { id: idText } = await context.params;
  const id = Number(idText);
  if (!Number.isInteger(id) || id < 1) return NextResponse.json({ error: "Invalid category" }, { status: 400 });

  const body = await request.json().catch(() => null);
  const parsed = parsePurchasingCategoryTransfer(body);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

  try {
    const result = await prisma.$transaction(async (tx) => {
      const current = await tx.purchasingCategory.findUnique({
        where: { id },
        include: {
          subCategories: { select: { inventoryArea: true } },
          products: { select: { id: true, name: true, inventoryArea: true } },
        },
      });
      if (!current) throw new Error("CATEGORY_NOT_FOUND");
      if (current.inventoryArea !== parsed.value.sourceInventoryArea) throw new Error("CATEGORY_SOURCE_CHANGED");
      if (
        current.subCategories.some((subCategory) => subCategory.inventoryArea !== current.inventoryArea)
        || current.products.some((product) => product.inventoryArea !== current.inventoryArea)
      ) {
        throw new Error("CATEGORY_AREA_DATA_MISMATCH");
      }

      const duplicateCategory = await tx.purchasingCategory.findFirst({
        where: {
          inventoryArea: parsed.value.destinationInventoryArea,
          name: { equals: current.name, mode: "insensitive" },
        },
        select: { id: true },
      });
      if (duplicateCategory) throw new Error("CATEGORY_NAME_CONFLICT");

      const uniqueProductNames = [...new Set(current.products.map((product) => product.name.trim().toLowerCase()))];
      const destinationProducts = uniqueProductNames.length
        ? await tx.purchasingProduct.findMany({
            where: {
              inventoryArea: parsed.value.destinationInventoryArea,
              OR: uniqueProductNames.map((name) => ({ name: { equals: name, mode: "insensitive" as const } })),
            },
            select: { name: true },
          })
        : [];
      if (hasPurchasingCategoryTransferProductConflict(
        current.products.map((product) => product.name),
        destinationProducts.map((product) => product.name),
      )) {
        throw new Error("CATEGORY_PRODUCT_NAME_CONFLICT");
      }

      const subCategoryResult = await tx.purchasingSubCategory.updateMany({
        where: { categoryId: id },
        data: { inventoryArea: parsed.value.destinationInventoryArea },
      });
      const productResult = await tx.purchasingProduct.updateMany({
        where: { categoryId: id },
        data: { inventoryArea: parsed.value.destinationInventoryArea },
      });
      if (subCategoryResult.count !== current.subCategories.length || productResult.count !== current.products.length) {
        throw new Error("CATEGORY_CONTENT_CHANGED");
      }

      const category = await tx.purchasingCategory.update({
        where: { id },
        data: { inventoryArea: parsed.value.destinationInventoryArea },
        include: { subCategories: { orderBy: { name: "asc" } } },
      });

      return {
        category,
        subCategoryCount: subCategoryResult.count,
        productCount: productResult.count,
      };
    }, { isolationLevel: "Serializable" });

    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "CATEGORY_NOT_FOUND") return NextResponse.json({ error: "Category not found" }, { status: 404 });
      if (error.message === "CATEGORY_SOURCE_CHANGED") return NextResponse.json({ error: "Category is no longer in the selected source area. Refresh and try again" }, { status: 409 });
      if (error.message === "CATEGORY_AREA_DATA_MISMATCH") return NextResponse.json({ error: "Category contents do not match its inventory area and cannot be transferred" }, { status: 409 });
      if (error.message === "CATEGORY_NAME_CONFLICT") return NextResponse.json({ error: "A category with this name already exists in the destination area" }, { status: 409 });
      if (error.message === "CATEGORY_PRODUCT_NAME_CONFLICT") return NextResponse.json({ error: "A product name conflicts with the destination area or another product in this category" }, { status: 409 });
      if (error.message === "CATEGORY_CONTENT_CHANGED") return NextResponse.json({ error: "Category contents changed during transfer. Refresh and try again" }, { status: 409 });
    }
    if (isPrismaError(error, "P2034")) return NextResponse.json({ error: "Category contents changed during transfer. Refresh and try again" }, { status: 409 });
    if (isPrismaError(error, "P2002")) return NextResponse.json({ error: "A category with this name already exists in the destination area" }, { status: 409 });
    console.error("Transfer purchasing category error:", error);
    return NextResponse.json({ error: "Unable to transfer category" }, { status: 500 });
  }
}

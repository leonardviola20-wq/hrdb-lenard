import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getAuthenticatedSession } from "@/lib/auth";
import { hasNoAssignedProducts, parsePurchasingSubCategoryEdit } from "@/lib/purchasingCategoryInput";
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

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const denied = await requireAccess(request);
  if (denied) return denied;

  const { id: idText } = await context.params;
  const id = Number(idText);
  if (!Number.isInteger(id) || id < 1) return NextResponse.json({ error: "Invalid sub-category" }, { status: 400 });

  const body = await request.json().catch(() => null);
  const parsed = parsePurchasingSubCategoryEdit(body);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

  try {
    const existing = await prisma.purchasingSubCategory.findFirst({
      where: { id, inventoryArea: parsed.value.inventoryArea },
      select: { id: true },
    });
    if (!existing) return NextResponse.json({ error: "Sub-category not found" }, { status: 404 });

    const subCategory = await prisma.purchasingSubCategory.update({
      where: { id },
      data: { name: parsed.value.name, code: parsed.value.code, description: parsed.value.description },
    });
    return NextResponse.json({ subCategory });
  } catch (error) {
    if (isPrismaError(error, "P2002")) {
      return NextResponse.json({ error: "That sub-category name already exists in its category" }, { status: 409 });
    }
    console.error("Update purchasing sub-category error:", error);
    return NextResponse.json({ error: "Unable to update sub-category" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const denied = await requireAccess(request);
  if (denied) return denied;

  const { id: idText } = await context.params;
  const id = Number(idText);
  if (!Number.isInteger(id) || id < 1) return NextResponse.json({ error: "Invalid sub-category" }, { status: 400 });

  const inventoryArea = request.nextUrl.searchParams.get("inventoryArea");
  if (inventoryArea !== "STOCKROOM" && inventoryArea !== "COMMISSARY") {
    return NextResponse.json({ error: "Select a valid inventory area" }, { status: 400 });
  }

  try {
    const deletedSubCategory = await prisma.$transaction(async (tx) => {
      const current = await tx.purchasingSubCategory.findFirst({
        where: { id, inventoryArea },
        select: {
          id: true,
          categoryId: true,
          name: true,
          _count: { select: { products: true } },
        },
      });
      if (!current) throw new Error("SUBCATEGORY_NOT_FOUND");
      if (!hasNoAssignedProducts(current._count.products)) throw new Error("SUBCATEGORY_HAS_PRODUCTS");

      const result = await tx.purchasingSubCategory.deleteMany({ where: { id, inventoryArea } });
      if (result.count !== 1) throw new Error("SUBCATEGORY_CHANGED");

      return current;
    }, { isolationLevel: "Serializable" });

    return NextResponse.json({
      subCategory: {
        id: deletedSubCategory.id,
        categoryId: deletedSubCategory.categoryId,
        name: deletedSubCategory.name,
      },
    });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "SUBCATEGORY_NOT_FOUND") return NextResponse.json({ error: "Sub-category not found" }, { status: 404 });
      if (error.message === "SUBCATEGORY_HAS_PRODUCTS") return NextResponse.json({ error: "Reassign all products to another sub-category before deleting this sub-category" }, { status: 409 });
      if (error.message === "SUBCATEGORY_CHANGED") return NextResponse.json({ error: "Sub-category changed during deletion. Refresh and try again" }, { status: 409 });
    }
    if (isPrismaError(error, "P2003") || isPrismaError(error, "P2034")) {
      return NextResponse.json({ error: "Sub-category contents changed during deletion. Refresh and try again" }, { status: 409 });
    }
    console.error("Delete purchasing sub-category error:", error);
    return NextResponse.json({ error: "Unable to delete sub-category" }, { status: 500 });
  }
}

import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getAuthenticatedSession } from "@/lib/auth";
import { hasNoAssignedProducts, parsePurchasingCategoryEdit } from "@/lib/purchasingCategoryInput";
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
  if (!Number.isInteger(id) || id < 1) return NextResponse.json({ error: "Invalid category" }, { status: 400 });

  const body = await request.json().catch(() => null);
  const parsed = parsePurchasingCategoryEdit(body);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

  try {
    const existing = await prisma.purchasingCategory.findFirst({
      where: { id, inventoryArea: parsed.value.inventoryArea },
      select: { id: true },
    });
    if (!existing) return NextResponse.json({ error: "Category not found" }, { status: 404 });

    const category = await prisma.purchasingCategory.update({
      where: { id },
      data: { name: parsed.value.name, code: parsed.value.code, description: parsed.value.description },
      include: { subCategories: { orderBy: { name: "asc" } } },
    });
    return NextResponse.json({ category });
  } catch (error) {
    if (isPrismaError(error, "P2002")) {
      return NextResponse.json({ error: "That category name already exists in this inventory area" }, { status: 409 });
    }
    console.error("Update purchasing category error:", error);
    return NextResponse.json({ error: "Unable to update category" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const denied = await requireAccess(request);
  if (denied) return denied;

  const { id: idText } = await context.params;
  const id = Number(idText);
  if (!Number.isInteger(id) || id < 1) return NextResponse.json({ error: "Invalid category" }, { status: 400 });

  const inventoryArea = request.nextUrl.searchParams.get("inventoryArea");
  if (inventoryArea !== "STOCKROOM" && inventoryArea !== "COMMISSARY") {
    return NextResponse.json({ error: "Select a valid inventory area" }, { status: 400 });
  }

  try {
    const deletedCategory = await prisma.$transaction(async (tx) => {
      const current = await tx.purchasingCategory.findFirst({
        where: { id, inventoryArea },
        select: {
          id: true,
          categoryNumber: true,
          name: true,
          _count: { select: { products: true } },
        },
      });
      if (!current) throw new Error("CATEGORY_NOT_FOUND");
      if (!hasNoAssignedProducts(current._count.products)) throw new Error("CATEGORY_HAS_PRODUCTS");

      const result = await tx.purchasingCategory.deleteMany({ where: { id, inventoryArea } });
      if (result.count !== 1) throw new Error("CATEGORY_CHANGED");

      return current;
    }, { isolationLevel: "Serializable" });

    return NextResponse.json({
      category: {
        id: deletedCategory.id,
        categoryNumber: deletedCategory.categoryNumber,
        name: deletedCategory.name,
      },
    });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "CATEGORY_NOT_FOUND") return NextResponse.json({ error: "Category not found" }, { status: 404 });
      if (error.message === "CATEGORY_HAS_PRODUCTS") return NextResponse.json({ error: "Reassign all products to another category before deleting this category" }, { status: 409 });
      if (error.message === "CATEGORY_CHANGED") return NextResponse.json({ error: "Category changed during deletion. Refresh and try again" }, { status: 409 });
    }
    if (isPrismaError(error, "P2003") || isPrismaError(error, "P2034")) {
      return NextResponse.json({ error: "Category contents changed during deletion. Refresh and try again" }, { status: 409 });
    }
    console.error("Delete purchasing category error:", error);
    return NextResponse.json({ error: "Unable to delete category" }, { status: 500 });
  }
}

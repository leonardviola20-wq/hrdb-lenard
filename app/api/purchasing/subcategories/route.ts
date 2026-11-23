import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getAuthenticatedSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

async function hasAccess(request: NextRequest) {
  const session = getAuthenticatedSession(request);
  if (!session) return false;
  if (session.role === "ADMIN") return true;
  if (typeof session.id !== "number") return false;
  const user = await prisma.user.findUnique({ where: { id: session.id }, select: { accessiblePages: true } });
  return Boolean(user?.accessiblePages.includes("/purchasing"));
}

export async function POST(request: NextRequest) {
  if (!(await hasAccess(request))) return NextResponse.json({ error: "Purchasing access required" }, { status: 403 });
  const body = await request.json().catch(() => null) as { categoryId?: unknown; name?: unknown; code?: unknown; description?: unknown; inventoryArea?: unknown } | null;
  const inventoryArea = body?.inventoryArea === "COMMISSARY" ? "COMMISSARY" : "STOCKROOM";
  const categoryId = Number(body?.categoryId);
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const code = typeof body?.code === "string" ? body.code.trim() || null : null;
  const description = typeof body?.description === "string" ? body.description.trim() || null : null;
  if (!Number.isInteger(categoryId) || categoryId < 1) return NextResponse.json({ error: "Select a valid category" }, { status: 400 });
  if (!name || name.length > 100) return NextResponse.json({ error: "Sub-category name must be between 1 and 100 characters" }, { status: 400 });
  try {
    const category = await prisma.purchasingCategory.findFirst({ where: { id: categoryId, inventoryArea, active: true } });
    if (!category) return NextResponse.json({ error: "Select a valid category in this inventory area" }, { status: 400 });
    const existing = await prisma.purchasingSubCategory.findUnique({ where: { categoryId_name: { categoryId, name } } });
    if (existing) {
      if (!existing.active) {
        const restored = await prisma.purchasingSubCategory.update({ where: { id: existing.id }, data: { inventoryArea, active: true, code, description } });
        return NextResponse.json({ subCategory: restored }, { status: 201 });
      }
      return NextResponse.json({ error: "That sub-category already exists" }, { status: 409 });
    }
    const subCategory = await prisma.purchasingSubCategory.create({ data: { inventoryArea, categoryId, name, code, description } });
    return NextResponse.json({ subCategory }, { status: 201 });
  } catch (error) {
    console.error("Create purchasing sub-category error:", error);
    return NextResponse.json({ error: "Unable to save sub-category" }, { status: 500 });
  }
}

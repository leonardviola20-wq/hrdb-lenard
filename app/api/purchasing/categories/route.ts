import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getAuthenticatedSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

async function requireAccess(request: NextRequest) {
  const session = getAuthenticatedSession(request);
  if (!session) return { denied: NextResponse.json({ error: "Not authenticated" }, { status: 401 }) };
  if (session.role !== "ADMIN") {
    if (typeof session.id !== "number") return { denied: NextResponse.json({ error: "Not authenticated" }, { status: 401 }) };
    const user = await prisma.user.findUnique({ where: { id: session.id }, select: { accessiblePages: true } });
    if (!user?.accessiblePages.includes("/purchasing")) return { denied: NextResponse.json({ error: "Purchasing access required" }, { status: 403 }) };
  }
  return { session };
}

export async function GET(request: NextRequest) {
  try {
    const access = await requireAccess(request);
    if ("denied" in access) return access.denied;
    const areaParam = request.nextUrl.searchParams.get("inventoryArea");
    if (areaParam && areaParam !== "STOCKROOM" && areaParam !== "COMMISSARY") {
      return NextResponse.json({ error: "Select a valid inventory area" }, { status: 400 });
    }
    const areaFilter = areaParam ? { inventoryArea: areaParam as "STOCKROOM" | "COMMISSARY" } : {};
    const categories = await prisma.purchasingCategory.findMany({
      where: areaFilter,
      include: {
        subCategories: {
          where: areaFilter,
          orderBy: { name: "asc" },
          include: { _count: { select: { products: true } } },
        },
        _count: { select: { products: true } },
      },
      orderBy: { name: "asc" },
    });
    return NextResponse.json({ categories });
  } catch (error) {
    console.error("Load purchasing categories error:", error);
    return NextResponse.json({ error: "Unable to load purchasing categories" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const access = await requireAccess(request);
  if ("denied" in access) return access.denied;
  const body = await request.json().catch(() => null) as { name?: unknown; code?: unknown; description?: unknown } | null;
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const inventoryArea = (body as { inventoryArea?: unknown })?.inventoryArea === "COMMISSARY" ? "COMMISSARY" : "STOCKROOM";
  const code = typeof body?.code === "string" ? body.code.trim() || null : null;
  const description = typeof body?.description === "string" ? body.description.trim() || null : null;
  if (!name || name.length > 100) return NextResponse.json({ error: "Category name must be between 1 and 100 characters" }, { status: 400 });

  try {
    const category = await prisma.purchasingCategory.upsert({
      where: { inventoryArea_name: { inventoryArea, name } },
      update: { active: true, code, description },
      create: { inventoryArea, name, code, description },
      include: { subCategories: true },
    });
    return NextResponse.json({ category }, { status: 201 });
  } catch (error) {
    console.error("Create purchasing category error:", error);
    return NextResponse.json({ error: "Unable to save category" }, { status: 500 });
  }
}

import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getAuthenticatedSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

async function requireAccess(request: NextRequest) {
  const session = getAuthenticatedSession(request);
  if (!session) return null;
  if (session.role === "ADMIN") return session;
  if (typeof session.id !== "number") return null;
  const user = await prisma.user.findUnique({ where: { id: session.id }, select: { accessiblePages: true } });
  return user?.accessiblePages.includes("/purchasing") ? session : null;
}

export async function GET(request: NextRequest) {
  if (!(await requireAccess(request))) return NextResponse.json({ error: "Purchasing access required" }, { status: 403 });
  try {
    const inventoryAreaParam = request.nextUrl.searchParams.get("inventoryArea");
    const inventoryArea: "STOCKROOM" | "COMMISSARY" | null =
      inventoryAreaParam === "COMMISSARY" ? "COMMISSARY"
      : inventoryAreaParam === "ALL" ? null
      : "STOCKROOM";
    const areaFilter: { inventoryArea?: "STOCKROOM" | "COMMISSARY" } = inventoryArea ? { inventoryArea } : {};
    const categoryFilter: { inventoryArea?: "STOCKROOM" | "COMMISSARY" } = inventoryArea ? { inventoryArea } : {};
    const [categories, branches, products, deliveries, allProductSkus] = await Promise.all([
      prisma.purchasingCategory.findMany({ where: categoryFilter, include: { subCategories: { where: areaFilter, orderBy: { name: "asc" } } }, orderBy: { name: "asc" } }),
      prisma.employeeCategory.findMany({ where: { type: "BRANCH", active: true }, orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }),
      prisma.purchasingProduct.findMany({
        where: areaFilter,
        include: {
          category: true,
          subCategory: true,
          stocks: true,
          _count: { select: { deliveryItems: true } },
        },
        orderBy: { name: "asc" },
      }),
      prisma.purchasingDelivery.findMany({ include: { items: { include: { product: true } } }, orderBy: [{ status: "asc" }, { scheduledDate: "asc" }] }),
      prisma.purchasingProduct.findMany({ select: { sku: true } }),
    ]);
    return NextResponse.json({ categories, branches: branches.map((branch) => branch.name), products, deliveries, allProductSkus: allProductSkus.map((product) => product.sku) });
  } catch (error) {
    console.error("Load purchasing inventory error:", error);
    return NextResponse.json({ error: "Unable to load purchasing inventory" }, { status: 500 });
  }
}

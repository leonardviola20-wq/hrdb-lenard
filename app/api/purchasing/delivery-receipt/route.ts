import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getAuthenticatedSession } from "@/lib/auth";
import {
  getPurchasingDeliveryReceiptAddressBranch,
  getPurchasingDeliveryReceiptBranding,
  isPurchasingDeliveryDestination,
} from "@/lib/purchasingDelivery";
import { prisma } from "@/lib/prisma";

async function requireAccess(request: NextRequest) {
  const session = getAuthenticatedSession(request);
  if (!session) return false;
  if (session.role === "ADMIN") return true;
  if (typeof session.id !== "number") return false;
  const user = await prisma.user.findUnique({ where: { id: session.id }, select: { accessiblePages: true } });
  return Boolean(user?.accessiblePages.includes("/purchasing"));
}

export async function GET(request: NextRequest) {
  if (!(await requireAccess(request))) return NextResponse.json({ error: "Purchasing access required" }, { status: 403 });
  const branch = request.nextUrl.searchParams.get("branch");
  if (!branch || !isPurchasingDeliveryDestination(branch)) {
    return NextResponse.json({ error: "Select a valid delivery branch" }, { status: 400 });
  }

  const logoEmployerName = branch === "Yasuo" ? "Mizan Food OPC" : "Asiyeh OPC";
  const addressBranch = getPurchasingDeliveryReceiptAddressBranch(branch);
  try {
    const employers = await prisma.employer.findMany({
      where: { OR: [{ name: logoEmployerName }, { branches: addressBranch }] },
      orderBy: { id: "asc" },
      select: { name: true, branches: true, logo: true, longAddress: true, shortAddress: true },
    });
    const branding = getPurchasingDeliveryReceiptBranding(branch, employers);
    if (!branding.logo) {
      return NextResponse.json({ error: `The ${branding.logoEmployerName} logo is missing or ambiguous` }, { status: 404 });
    }
    if (!branding.address) {
      return NextResponse.json({ error: `No unique address is assigned to ${branch}` }, { status: 404 });
    }

    return NextResponse.json({ branding }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("Load purchasing delivery receipt branding error:", error);
    const details = error instanceof Error ? error.message : "Unknown database error";
    return NextResponse.json({
      error: process.env.NODE_ENV === "development" ? details : "Unable to load receipt branding",
    }, { status: 500 });
  }
}

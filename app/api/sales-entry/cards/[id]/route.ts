import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { authorizeSalesEntry, checkSalesEntryWriteRateLimit } from "@/lib/salesEntryAccess";

type RouteContext = { params: Promise<{ id: string }> };

/**
 * Admin-only soft delete of a shared card type. The row stays in place so
 * existing SalesEntryCard records keep their historical card name; only
 * `active` flips to false so the type disappears from new-entry selectors.
 */
export async function DELETE(request: NextRequest, { params }: RouteContext) {
  const access = await authorizeSalesEntry(request);
  if (!access.authorized) return access.response;
  if (!access.isAdmin) {
    return NextResponse.json({ error: "Administrator access required" }, { status: 403 });
  }
  const rateLimitError = checkSalesEntryWriteRateLimit(request, access.userId);
  if (rateLimitError) return rateLimitError;
  const id = Number((await params).id);
  if (!Number.isSafeInteger(id) || id <= 0) {
    return NextResponse.json({ error: "Invalid card type" }, { status: 400 });
  }
  try {
    const updated = await prisma.salesCardType.updateMany({
      where: { id, active: true },
      data: { active: false },
    });
    if (!updated.count) {
      return NextResponse.json({ error: "Card type not found" }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Delete Sales Entry card type error:", error);
    return NextResponse.json({ error: "Unable to delete card type" }, { status: 500 });
  }
}

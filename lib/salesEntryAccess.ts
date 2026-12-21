import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getAuthenticatedSession } from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { prisma } from "@/lib/prisma";

type SalesEntryAuthorization =
  | { authorized: true; userId: number; isAdmin: boolean }
  | { authorized: false; response: NextResponse };

export async function authorizeSalesEntry(request: NextRequest): Promise<SalesEntryAuthorization> {
  const session = getAuthenticatedSession(request);
  if (!session) {
    return { authorized: false, response: NextResponse.json({ error: "Not authenticated" }, { status: 401 }) };
  }
  if (typeof session.id !== "number") {
    return { authorized: false, response: NextResponse.json({ error: "Not authenticated" }, { status: 401 }) };
  }
  if (session.role === "ADMIN") return { authorized: true, userId: session.id, isAdmin: true };

  try {
    const user = await prisma.user.findUnique({
      where: { id: session.id },
      select: { accessiblePages: true },
    });
    if (!user?.accessiblePages.includes("/sales-entry")) {
      return { authorized: false, response: NextResponse.json({ error: "Sales Entry access required" }, { status: 403 }) };
    }
    return { authorized: true, userId: session.id, isAdmin: false };
  } catch (error) {
    console.error("Authorize Sales Entry error:", error);
    return { authorized: false, response: NextResponse.json({ error: "Unable to verify Sales Entry access" }, { status: 500 }) };
  }
}

export function checkSalesEntryWriteRateLimit(request: NextRequest, userId: number) {
  const result = checkRateLimit(
    `sales-entry-write:${userId}:${getClientIp(request)}`,
    30,
    60_000,
  );
  if (result.allowed) return null;
  return NextResponse.json(
    { error: "Too many sales entry changes. Please try again shortly." },
    { status: 429, headers: { "Retry-After": String(result.retryAfterSeconds) } },
  );
}

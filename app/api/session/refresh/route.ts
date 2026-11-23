import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import {
  createSessionToken,
  getAuthenticatedSession,
  SESSION_COOKIE_NAME,
  sessionCookieOptions,
} from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  const session = getAuthenticatedSession(req);
  if (typeof session?.id !== "number") {
    return NextResponse.json({ error: "Not authenticated" }, {
      status: 401,
      headers: { "Cache-Control": "no-store" },
    });
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: session.id },
      select: {
        id: true,
        email: true,
        role: true,
        canAccessEmployees: true,
        accessiblePages: true,
        emailVerified: true,
      },
    });
    if (!user || !user.emailVerified) {
      return NextResponse.json({ error: "Not authenticated" }, {
        status: 401,
        headers: { "Cache-Control": "no-store" },
      });
    }

    const token = createSessionToken({
      id: user.id,
      email: user.email,
      role: user.role,
      canAccessEmployees: user.canAccessEmployees,
      accessiblePages: user.accessiblePages,
    });
    const response = NextResponse.json({ message: "Session refreshed" }, {
      headers: { "Cache-Control": "no-store" },
    });
    response.cookies.set(SESSION_COOKIE_NAME, token, sessionCookieOptions());
    return response;
  } catch (error) {
    console.error("Session refresh error:", error);
    return NextResponse.json({ error: "Unable to renew your session" }, {
      status: 500,
      headers: { "Cache-Control": "no-store" },
    });
  }
}

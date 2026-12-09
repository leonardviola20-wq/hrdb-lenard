import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import {
  createSessionToken,
  getAuthenticatedSession,
  SESSION_COOKIE_NAME,
  sessionCookieOptions,
  sessionTokenLifetimeSeconds,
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

    // Renewal keeps the original sign-in time, so it can never push a session
    // past the 12-hour hard cap; the cookie lifetime shrinks to match.
    const lifetimeSeconds = sessionTokenLifetimeSeconds(session);
    if (lifetimeSeconds <= 0) {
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
      sessionStartedAt: session.sessionStartedAt,
    });
    const response = NextResponse.json({ message: "Session refreshed" }, {
      headers: { "Cache-Control": "no-store" },
    });
    response.cookies.set(SESSION_COOKIE_NAME, token, sessionCookieOptions(lifetimeSeconds));
    return response;
  } catch (error) {
    console.error("Session refresh error:", error);
    return NextResponse.json({ error: "Unable to renew your session" }, {
      status: 500,
      headers: { "Cache-Control": "no-store" },
    });
  }
}

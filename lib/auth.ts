import type { NextRequest } from "next/server";
import jwt, { type JwtPayload } from "jsonwebtoken";
import {
  getSessionTokenLifetimeSeconds,
  SESSION_MAX_LIFETIME_MS,
} from "@/lib/sessionIdle";

export const SESSION_COOKIE_NAME = "token";

export type Session = JwtPayload & {
  id?: number;
  email?: string;
  username?: string | null;
  role?: string;
  canAccessEmployees?: boolean;
  accessiblePages?: string[];
  /** Absolute session start (Unix seconds); the 12-hour hard cap is measured from here. */
  sessionStartedAt?: number;
};

export type SessionTokenPayload = {
  id: number;
  email?: string;
  username?: string | null;
  role?: string;
  canAccessEmployees?: boolean;
  accessiblePages?: string[];
  /** Carried over from the previous token by renewal; defaults to "now" on sign-in. */
  sessionStartedAt?: number;
};

/** Seconds remaining before the 12-hour hard cap; never more than the role's token lifetime. */
function remainingLifetimeSeconds(role: string | undefined, sessionStartedAt: number | undefined, nowSeconds: number) {
  const lifetime = getSessionTokenLifetimeSeconds(role);
  if (typeof sessionStartedAt !== "number" || !Number.isFinite(sessionStartedAt) || sessionStartedAt <= 0) {
    return lifetime;
  }
  const remaining = Math.ceil((sessionStartedAt * 1000 + SESSION_MAX_LIFETIME_MS - nowSeconds * 1000) / 1000);
  return Math.max(0, Math.min(lifetime, remaining));
}

/**
 * Signs a session token. The token never outlives the 12-hour hard cap counted
 * from `sessionStartedAt`, so renewing right before the cap cannot extend a
 * session past it.
 */
export function createSessionToken(payload: SessionTokenPayload): string {
  const nowSeconds = Math.floor(Date.now() / 1000);
  const sessionStartedAt = payload.sessionStartedAt ?? nowSeconds;
  const expiresIn = remainingLifetimeSeconds(payload.role, sessionStartedAt, nowSeconds);
  return jwt.sign({ ...payload, sessionStartedAt }, process.env.JWT_SECRET!, {
    expiresIn: Math.max(1, expiresIn),
  });
}

export function sessionCookieOptions(lifetimeSeconds: number = getSessionTokenLifetimeSeconds()) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict" as const,
    path: "/",
    maxAge: lifetimeSeconds,
  };
}

/** Seconds a freshly renewed token should live, honouring the hard cap. */
export function sessionTokenLifetimeSeconds(session: Session | null): number {
  const nowSeconds = Math.floor(Date.now() / 1000);
  return remainingLifetimeSeconds(session?.role, session?.sessionStartedAt, nowSeconds);
}

/**
 * Verifies the auth cookie and returns the decoded session, or null when the
 * token is missing, malformed or expired.
 */
export function getAuthenticatedSession(req: NextRequest): Session | null {
  const token: string | undefined = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET!);
    return typeof payload === "string" ? null : (payload as Session);
  } catch {
    return null;
  }
}

/**
 * Convenience wrapper returning only the authenticated user id, or null when
 * the request carries no valid numeric subject.
 */
export function getAuthenticatedUserId(req: NextRequest): number | null {
  const session: Session | null = getAuthenticatedSession(req);
  return typeof session?.id === "number" ? session.id : null;
}

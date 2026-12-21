import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getAuthenticatedUserId } from "@/lib/auth";
import { PASSWORD_BREACH_COOKIE_NAME, passwordBreachCookieOptions } from "@/lib/passwordBreachCookie";

/** Dismisses the post-sign-in "change your password" prompt. */
export async function POST(req: NextRequest) {
  if (getAuthenticatedUserId(req) === null) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }
  const response = NextResponse.json({ message: "Dismissed" });
  response.cookies.set(PASSWORD_BREACH_COOKIE_NAME, "", passwordBreachCookieOptions(0));
  return response;
}

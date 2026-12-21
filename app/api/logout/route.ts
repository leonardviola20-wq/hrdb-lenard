import { NextResponse } from "next/server";
import { PASSWORD_BREACH_COOKIE_NAME, passwordBreachCookieOptions } from "@/lib/passwordBreachCookie";

export async function POST() {
  const response = NextResponse.json({ message: "Logged out" });
  response.cookies.set("token", "", {
    httpOnly: true,
    expires: new Date(0),
    sameSite: "strict",
    path: "/",
  });
  response.cookies.set(PASSWORD_BREACH_COOKIE_NAME, "", passwordBreachCookieOptions(0));
  return response;
}

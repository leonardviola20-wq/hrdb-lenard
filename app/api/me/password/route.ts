import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUserId } from "@/lib/auth";
import { BREACHED_PASSWORD_MESSAGE, isBreachedPassword, passwordRuleMessage, validatePassword } from "@/lib/passwordPolicy";
import { PASSWORD_BREACH_COOKIE_NAME, passwordBreachCookieOptions } from "@/lib/passwordBreachCookie";

export async function POST(req: NextRequest) {
  const userId = getAuthenticatedUserId(req);
  if (userId === null) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const { currentPassword, newPassword, confirmPassword } = body;
  if (
    typeof currentPassword !== "string"
    || typeof newPassword !== "string"
    || typeof confirmPassword !== "string"
  ) {
    return NextResponse.json({ error: "All password fields are required" }, { status: 400 });
  }

  if (newPassword !== confirmPassword) {
    return NextResponse.json({ error: "New passwords do not match" }, { status: 400 });
  }

  if (!validatePassword(newPassword).ok) {
    return NextResponse.json(
      { error: passwordRuleMessage().replace("characters", "bytes") },
      { status: 400 }
    );
  }

  if (isBreachedPassword(newPassword)) {
    return NextResponse.json({ error: BREACHED_PASSWORD_MESSAGE }, { status: 400 });
  }

  if (currentPassword === newPassword) {
    return NextResponse.json({ error: "Choose a password different from your current password" }, { status: 400 });
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, password: true },
    });
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    if (!(await bcrypt.compare(currentPassword, user.password))) {
      return NextResponse.json({ error: "Current password is incorrect" }, { status: 400 });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await prisma.user.update({
      where: { id: userId },
      data: { password: hashedPassword },
    });

    const response = NextResponse.json({ message: "Password changed successfully" });
    // A new password retires any pending breach prompt.
    response.cookies.set(PASSWORD_BREACH_COOKIE_NAME, "", passwordBreachCookieOptions(0));
    return response;
  } catch (error) {
    console.error("Change password error:", error);
    return NextResponse.json({ error: "Unable to change password" }, { status: 500 });
  }
}
import assert from "node:assert/strict";
import { after, describe, it } from "node:test";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { NextRequest } from "next/server";
import { POST as login } from "../app/api/login/route";
import { SESSION_MAX_LIFETIME_MS } from "./sessionIdle";
import { prisma } from "./prisma";

const originalJwtSecret = process.env.JWT_SECRET;
const originalFindUnique = Object.getOwnPropertyDescriptor(prisma.user, "findUnique");
process.env.JWT_SECRET = "login-api-tests-only";

const password = "LoginTest-1A!";
const passwordHash = bcrypt.hashSync(password, 4);

after(() => {
  if (originalJwtSecret === undefined) delete process.env.JWT_SECRET;
  else process.env.JWT_SECRET = originalJwtSecret;
  if (originalFindUnique) Object.defineProperty(prisma.user, "findUnique", originalFindUnique);
  else Reflect.deleteProperty(prisma.user, "findUnique");
});

function loginRequest(email: string, candidate: string) {
  return new NextRequest("http://localhost/api/login", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email, password: candidate }),
  });
}

function mockUser(role: "USER" | "ADMIN") {
  Object.defineProperty(prisma.user, "findUnique", {
    configurable: true,
    value: async () => ({
      id: 123,
      email: "user@example.test",
      password: passwordHash,
      role,
      canAccessEmployees: false,
      accessiblePages: ["/tasks"],
      emailVerified: true,
    }),
  });
}

describe("login API session lifetime", () => {
  it("issues a thirty-minute token to a regular user", async () => {
    mockUser("USER");
    const response = await login(loginRequest("user@example.test", password));
    assert.equal(response.status, 200);

    const token = response.cookies.get("token")?.value;
    assert.ok(token);
    const payload = jwt.verify(token, process.env.JWT_SECRET!) as jwt.JwtPayload;
    assert.equal(payload.exp! - payload.iat!, 30 * 60);
    assert.match(response.headers.get("set-cookie") ?? "", /Max-Age=1800/i);
  });

  it("issues a fifteen-minute token to an admin", async () => {
    mockUser("ADMIN");
    const response = await login(loginRequest("user@example.test", password));
    assert.equal(response.status, 200);

    const token = response.cookies.get("token")?.value;
    assert.ok(token);
    const payload = jwt.verify(token, process.env.JWT_SECRET!) as jwt.JwtPayload;
    assert.equal(payload.exp! - payload.iat!, 15 * 60);
    assert.match(response.headers.get("set-cookie") ?? "", /Max-Age=900/i);
  });

  it("starts a fresh 12-hour hard-cap window on every sign-in", async () => {
    mockUser("USER");
    const before = Math.floor(Date.now() / 1000);
    const response = await login(loginRequest("user@example.test", password));
    const token = response.cookies.get("token")?.value;
    assert.ok(token);

    const payload = jwt.verify(token, process.env.JWT_SECRET!) as jwt.JwtPayload;
    assert.equal(typeof payload.sessionStartedAt, "number");
    // A sign-in ignores any earlier start time, so the cap is a full 12 hours out.
    assert.ok(payload.sessionStartedAt! >= before);
    assert.ok(
      payload.sessionStartedAt! * 1000 + SESSION_MAX_LIFETIME_MS > Date.now() + SESSION_MAX_LIFETIME_MS - 5000,
    );
  });

  it("rejects a wrong password without issuing a token", async () => {
    mockUser("USER");
    const response = await login(loginRequest("user@example.test", "WrongPass-1A!"));
    assert.equal(response.status, 401);
    assert.equal(response.cookies.get("token"), undefined);
  });
});

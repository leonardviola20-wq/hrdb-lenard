import assert from "node:assert/strict";
import { after, describe, it } from "node:test";
import jwt from "jsonwebtoken";
import { NextRequest } from "next/server";
import { POST as refreshSession } from "../app/api/session/refresh/route";
import { prisma } from "./prisma";

const originalJwtSecret = process.env.JWT_SECRET;
const originalFindUnique = Object.getOwnPropertyDescriptor(prisma.user, "findUnique");
process.env.JWT_SECRET = "session-refresh-api-tests-only";

after(() => {
  if (originalJwtSecret === undefined) delete process.env.JWT_SECRET;
  else process.env.JWT_SECRET = originalJwtSecret;
  if (originalFindUnique) Object.defineProperty(prisma.user, "findUnique", originalFindUnique);
  else Reflect.deleteProperty(prisma.user, "findUnique");
});

function createRequest(token?: string) {
  return new NextRequest("http://localhost/api/session/refresh", {
    method: "POST",
    headers: token ? { cookie: `token=${token}` } : undefined,
  });
}

describe("session refresh API", () => {
  it("renews a valid session for five minutes", async () => {
    Object.defineProperty(prisma.user, "findUnique", {
      configurable: true,
      value: async () => ({
        id: 123,
        email: "user@example.test",
        role: "USER",
        canAccessEmployees: false,
        accessiblePages: ["/tasks"],
        emailVerified: true,
      }),
    });
    const originalToken = jwt.sign({
      id: 123,
      email: "user@example.test",
      role: "USER",
      accessiblePages: ["/tasks"],
    }, process.env.JWT_SECRET!);

    const response = await refreshSession(createRequest(originalToken));
    const renewedToken = response.cookies.get("token")?.value;
    assert.equal(response.status, 200);
    assert.ok(renewedToken);

    const payload = jwt.verify(renewedToken, process.env.JWT_SECRET!) as jwt.JwtPayload;
    assert.equal(payload.id, 123);
    assert.equal(payload.role, "USER");
    assert.equal(payload.exp! - payload.iat!, 300);
    assert.match(response.headers.get("set-cookie") ?? "", /Max-Age=300/i);
  });

  it("rejects a session for an account that is no longer verified", async () => {
    Object.defineProperty(prisma.user, "findUnique", {
      configurable: true,
      value: async () => null,
    });
    const token = jwt.sign({ id: 123 }, process.env.JWT_SECRET!);

    const response = await refreshSession(createRequest(token));
    assert.equal(response.status, 401);
  });

  it("rejects missing and expired sessions", async () => {
    const missing = await refreshSession(createRequest());
    assert.equal(missing.status, 401);

    const expiredToken = jwt.sign({
      id: 123,
      exp: Math.floor(Date.now() / 1000) - 1,
    }, process.env.JWT_SECRET!);
    const expired = await refreshSession(createRequest(expiredToken));
    assert.equal(expired.status, 401);
  });
});

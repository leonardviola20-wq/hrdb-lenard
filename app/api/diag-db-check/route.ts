import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { createHash } from "node:crypto";
import { prisma } from "@/lib/prisma";

/**
 * TEMPORARY deployment diagnostic. Token-gated by a hash of JWT_SECRET so it is
 * not an open endpoint. Remove after the production DB issue is resolved.
 */
export async function GET(request: NextRequest) {
  const expected = createHash("sha256")
    .update(String(process.env.JWT_SECRET ?? ""))
    .digest("hex")
    .slice(0, 16);
  if (request.nextUrl.searchParams.get("t") !== expected) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const out: Record<string, unknown> = {
    nodeEnv: process.env.NODE_ENV,
    hasDatabaseUrl: Boolean(process.env.DATABASE_URL),
    databaseUrlShape: (() => {
      try {
        const u = new URL(String(process.env.DATABASE_URL));
        return { host: u.hostname, db: u.pathname, params: [...u.searchParams.keys()] };
      } catch {
        return "unparseable";
      }
    })(),
    hasJwtSecret: Boolean(process.env.JWT_SECRET),
  };
  try {
    const r = await prisma.$queryRawUnsafe("SELECT current_database() AS db");
    out.db = r;
  } catch (err) {
    out.dbError = {
      message: err instanceof Error ? err.message : String(err),
      code: (err as { code?: string }).code ?? null,
      name: err instanceof Error ? err.name : null,
    };
  }
  return NextResponse.json(out, { headers: { "Cache-Control": "private, no-store" } });
}

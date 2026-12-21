import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/**
 * TEMPORARY deployment diagnostic. Returns only non-secret env shape and the
 * database error (if any). Remove after the production DB issue is resolved.
 */
export async function GET() {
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
    jwtSecretLength: String(process.env.JWT_SECRET ?? "").length,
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

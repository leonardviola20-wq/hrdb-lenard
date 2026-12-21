import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { authorizeSalesEntry, checkSalesEntryWriteRateLimit } from "@/lib/salesEntryAccess";

export async function POST(request: NextRequest) {
  const access = await authorizeSalesEntry(request);
  if (!access.authorized) return access.response;
  const rateLimitError = checkSalesEntryWriteRateLimit(request, access.userId);
  if (rateLimitError) return rateLimitError;
  const body: unknown = await request.json().catch(() => null);
  const name = typeof body === "object" && body !== null && "name" in body && typeof body.name === "string"
    ? body.name.trim()
    : "";
  if (!name || name.length > 60) {
    return NextResponse.json({ error: "Card name must be between 1 and 60 characters" }, { status: 400 });
  }
  const normalizedName = name.toLocaleLowerCase("en-US");
  try {
    const cardType = await prisma.salesCardType.create({ data: { name, normalizedName } });
    return NextResponse.json({ cardType }, { status: 201 });
  } catch (error) {
    console.error("Create Sales Entry card type error:", error);
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return NextResponse.json({ error: "That card type already exists" }, { status: 409 });
    }
    return NextResponse.json({ error: "Unable to add card type" }, { status: 500 });
  }
}

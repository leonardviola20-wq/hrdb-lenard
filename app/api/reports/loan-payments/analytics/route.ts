import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { calculateLoanPaymentAnalytics, type LoanPaymentRecord } from "@/lib/loanPaymentAnalytics";
import { prisma } from "@/lib/prisma";
import { authorizeReports } from "@/lib/sssReportAccess";
import { getSssLoanReportsPrisma } from "@/lib/sssReportPrisma";

export async function GET(request: NextRequest) {
  const access = await authorizeReports(request);
  if (access.error) return access.error;

  const params = request.nextUrl.searchParams;
  const employerIdParam = params.get("employerId");
  const employerId = employerIdParam ? Number(employerIdParam) : null;

  if (
    employerIdParam
    && (!/^\d+$/.test(employerIdParam) || !Number.isSafeInteger(employerId) || employerId === null || employerId <= 0)
  ) {
    return NextResponse.json({ error: "Select a valid employer." }, { status: 400 });
  }

  const where = {
    kind: "LOAN",
    payDate: { not: null },
    amountPaid: { not: null },
    ...(employerId === null ? {} : { employerId }),
  };

  try {
    const [sssReports, pagibigReports] = await Promise.all([
      getSssLoanReportsPrisma().sssReport.findMany({
        where,
        select: { employerId: true, payDate: true, amountPaid: true },
      }),
      prisma.pagibigReport.findMany({
        where,
        select: { employerId: true, payDate: true, amountPaid: true },
      }),
    ]);

    const records: LoanPaymentRecord[] = [
      ...sssReports.map((report) => ({
        provider: "SSS" as const,
        employerId: report.employerId,
        payDate: report.payDate?.toISOString().slice(0, 10) ?? null,
        amountPaid: report.amountPaid?.toFixed(2) ?? null,
      })),
      ...pagibigReports.map((report) => ({
        provider: "PAGIBIG" as const,
        employerId: report.employerId,
        payDate: report.payDate?.toISOString().slice(0, 10) ?? null,
        amountPaid: report.amountPaid?.toFixed(2) ?? null,
      })),
    ];

    return NextResponse.json(
      { analytics: calculateLoanPaymentAnalytics(records, { employerId }) },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    console.error("Load loan payment analytics error:", error);
    return NextResponse.json({ error: "Unable to load loan payment analytics" }, { status: 500 });
  }
}

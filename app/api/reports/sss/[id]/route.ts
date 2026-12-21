import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { Prisma } from "@prisma/client";
import { authorizeSssReports } from "@/lib/sssReportAccess";
import { getSssContributionBracketForYear, toSssMoney } from "@/lib/sssContributionTable";
import {
  isLoanAccountLinkedToReportEmployee,
  isSssLoanListAccountLinkedToReportEmployee,
  normalizeSssLoanAccountNumber,
  parseSssReportLoanReference,
  sssReportLoanReferenceKey,
} from "@/lib/sssReportLoanEntry";
import { isSssReportPaidAndPosted } from "@/lib/sssReportPaymentStatus";
import { prisma } from "@/lib/prisma";
import {
  findSssReportDatabase,
  getSssLoansPrisma,
  getSssContributionsPrisma,
} from "@/lib/sssReportPrisma";

type RouteContext = { params: Promise<{ id: string }> };
type ReportEntryInput = { employeeId: number; sssLoanId?: unknown; loanId?: unknown; monthlySalaryCredit?: unknown; loanAmount?: unknown };
const paymentTypes = ["Cash", "Check", "Bank", "GCash", "Others"];

function parseMoney(value: unknown) {
  if (typeof value !== "number" && typeof value !== "string") return null;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > 999_999_999.99) return null;
  return Math.round(parsed * 100);
}

function formatEmployeeName(employee: { firstName: string; middleName: string | null; lastName: string }) {
  const middleInitial = employee.middleName?.trim().charAt(0);
  return `${employee.lastName}, ${employee.firstName}${middleInitial ? ` ${middleInitial.toLocaleUpperCase()}.` : ""}`;
}



export async function PUT(request: NextRequest, { params }: RouteContext) {
  const access = await authorizeSssReports(request);
  if (access.error) return access.error;
  if (access.session?.role !== "ADMIN") {
    return NextResponse.json({ error: "Admin access is required to edit SSS reports" }, { status: 403 });
  }

  const id = Number((await params).id);
  if (!Number.isSafeInteger(id) || id <= 0) return NextResponse.json({ error: "Invalid SSS report id" }, { status: 400 });
  const payload: unknown = await request.json().catch(() => null);
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return NextResponse.json({ error: "Invalid SSS report" }, { status: 400 });
  }

  const body = payload as Record<string, unknown>;
  const kind = body.kind === "CONTRIBUTION" || body.kind === "LOAN" ? body.kind : null;
  const employerId = Number(body.employerId);
  const applicableMonth = Number(body.applicableMonth);
  const applicableYear = Number(body.applicableYear);
  const prn = typeof body.prn === "string" ? body.prn.trim() : "";
  const amountDueCents = parseMoney(body.amountDue);
  const entries = body.entries;
  if (!kind || !Number.isSafeInteger(employerId) || employerId <= 0
    || !Number.isInteger(applicableMonth) || applicableMonth < 1 || applicableMonth > 12
    || !Number.isInteger(applicableYear) || applicableYear < 2023 || applicableYear > 2200
    || !prn || prn.length > 80 || amountDueCents === null
    || !Array.isArray(entries) || entries.length === 0 || entries.length > 3000
    || !entries.every((entry) => entry && typeof entry === "object" && Number.isSafeInteger(entry.employeeId) && entry.employeeId > 0)) {
    return NextResponse.json({ error: "Complete the report details and add at least one valid employee entry" }, { status: 400 });
  }

  const reportEntries = entries as ReportEntryInput[];
  const employeeIds = reportEntries.map((entry) => entry.employeeId);
  const uniqueEmployeeIds = [...new Set(employeeIds)];
  const loanReferences = reportEntries.map(parseSssReportLoanReference);
  const validLoanReferences = loanReferences.filter((reference) => reference !== null);
  const loanReferenceKeys = validLoanReferences.map(sssReportLoanReferenceKey);
  const sssLoanIds = validLoanReferences.flatMap((reference) => reference.source === "SSS_LOAN" ? [reference.id] : []);
  const loanListIds = validLoanReferences.flatMap((reference) => reference.source === "LOAN_LIST" ? [reference.id] : []);
  if (kind === "CONTRIBUTION" && new Set(employeeIds).size !== employeeIds.length) {
    return NextResponse.json({ error: "An employee can only be added once to a report" }, { status: 400 });
  }
  if (kind === "LOAN" && (validLoanReferences.length !== reportEntries.length
    || new Set(loanReferenceKeys).size !== loanReferenceKeys.length)) {
    return NextResponse.json({ error: "Each loan report row must reference a unique saved loan account" }, { status: 400 });
  }

  try {
    const existingReport = kind === "LOAN"
      ? await getSssLoansPrisma().sssReport.findUnique({
        where: { id },
        select: { kind: true, amountDue: true, amountPaid: true, payDate: true },
      })
      : await getSssContributionsPrisma().sssReport.findUnique({
        where: { id },
        select: { kind: true, amountDue: true, amountPaid: true, payDate: true },
      });
    if (!existingReport) return NextResponse.json({ error: "SSS report not found" }, { status: 404 });
    if (existingReport.kind !== kind) {
      return NextResponse.json({ error: "An SSS report cannot be changed to a different report type" }, { status: 409 });
    }
    if (!isSssReportPaidAndPosted({
      amountDue: existingReport.amountDue.toString(),
      amountPaid: existingReport.amountPaid?.toString() ?? null,
      payDate: existingReport.payDate,
    })) {
      return NextResponse.json({ error: "Only paid and posted SSS reports can be updated" }, { status: 409 });
    }
    const [employer, employees, loans, loanListLoans] = await Promise.all([
      prisma.employer.findUnique({
        where: { id: employerId },
        select: { id: true, name: true, shortAddress: true, longAddress: true, sss: true },
      }),
      prisma.employee.findMany({
        where: { id: { in: uniqueEmployeeIds } },
        select: {
          id: true, employeeCode: true, firstName: true, middleName: true, lastName: true, sssNumber: true,
          employerId: true, employer: { select: { name: true } },
        },
      }),
      kind === "LOAN"
        ? getSssLoansPrisma().sssLoan.findMany({
          where: { id: { in: sssLoanIds } },
          select: { id: true, employeeId: true, loanAccountNumber: true },
        })
        : Promise.resolve([]),
      kind === "LOAN"
        ? getSssLoansPrisma().loan.findMany({
          where: { id: { in: loanListIds }, provider: "SSS" },
          select: { id: true, provider: true, employeeId: true, loanAccountNumber: true },
        })
        : Promise.resolve([]),
    ]);
    if (!employer) return NextResponse.json({ error: "Employer not found" }, { status: 404 });
    if (employees.length !== uniqueEmployeeIds.length) {
      return NextResponse.json({ error: "Each selected employee must still exist" }, { status: 400 });
    }
    if (kind === "LOAN" && (loans.length !== sssLoanIds.length || loanListLoans.length !== loanListIds.length)) {
      return NextResponse.json({ error: "Each loan report row must reference a saved loan account" }, { status: 400 });
    }

    const employeeById = new Map(employees.map((employee) => [employee.id, employee]));
    const sssLoanById = new Map(loans.map((loan) => [loan.id, loan]));
    const loanListById = new Map(loanListLoans.map((loan) => [loan.id, loan]));
    const seenAccountNumbers = new Set<string>();
    let totalCents = 0;
    const entryData = reportEntries.map((entry, index) => {
      const employee = employeeById.get(entry.employeeId)!;
      if (kind === "CONTRIBUTION") {
        const bracket = getSssContributionBracketForYear(applicableYear, Number(entry.monthlySalaryCredit));
        if (!bracket) throw new Error("Each employee must have a valid SSS compensation range");
        totalCents += Math.round(bracket.total * 100);
        return {
          employeeId: employee.id,
          employeeCode: employee.employeeCode,
          employeeName: formatEmployeeName(employee),
          employeeSssNumber: employee.sssNumber,
          employeeEmployerId: employee.employerId,
          employeeEmployerName: employee.employer?.name ?? null,
          salaryRange: bracket.range,
          monthlySalaryCredit: new Prisma.Decimal(toSssMoney(bracket.monthlySalaryCredit)),
          employeeSs: new Prisma.Decimal(toSssMoney(bracket.employeeSs)),
          employerSs: new Prisma.Decimal(toSssMoney(bracket.employerSs)),
          employeeMpf: new Prisma.Decimal(toSssMoney(bracket.employeeMpf)),
          employerMpf: new Prisma.Decimal(toSssMoney(bracket.employerMpf)),
          ec: new Prisma.Decimal(toSssMoney(bracket.ec)),
          loanAmount: new Prisma.Decimal("0.00"),
          totalAmount: new Prisma.Decimal(toSssMoney(bracket.total)),
        };
      }

      const loanCents = parseMoney(entry.loanAmount);
      if (loanCents === null || loanCents <= 0) throw new Error("Each loan entry must have an amount greater than zero");
      const reference = loanReferences[index];
      if (!reference) throw new Error("Each loan entry must reference a saved loan account");
      let loanAccountNumber: string;
      let sssLoanId: number | null = null;
      let loanId: string | null = null;
      if (reference.source === "SSS_LOAN") {
        const loan = sssLoanById.get(reference.id);
        if (!isLoanAccountLinkedToReportEmployee(loan, employee.id)) {
          throw new Error("Each loan entry must reference a saved loan account belonging to that employee");
        }
        sssLoanId = loan.id;
        loanAccountNumber = loan.loanAccountNumber;
      } else {
        const loan = loanListById.get(reference.id);
        if (!isSssLoanListAccountLinkedToReportEmployee(loan, employee.id)) {
          throw new Error("Each loan entry must reference a saved SSS loan account belonging to that employee");
        }
        loanId = loan.id;
        loanAccountNumber = loan.loanAccountNumber;
      }
      const accountNumberKey = normalizeSssLoanAccountNumber(loanAccountNumber);
      if (!accountNumberKey || seenAccountNumbers.has(accountNumberKey)) {
        throw new Error("Each loan entry must reference a unique loan account number");
      }
      seenAccountNumbers.add(accountNumberKey);
      totalCents += loanCents;
      return {
        employeeId: employee.id,
        sssLoanId,
        loanId,
        loanAccountNumber,
        employeeCode: employee.employeeCode,
        employeeName: formatEmployeeName(employee),
        employeeSssNumber: employee.sssNumber,
        employeeEmployerId: employee.employerId,
        employeeEmployerName: employee.employer?.name ?? null,
        salaryRange: null,
        monthlySalaryCredit: null,
        employeeSs: new Prisma.Decimal("0.00"),
        employerSs: new Prisma.Decimal("0.00"),
        employeeMpf: new Prisma.Decimal("0.00"),
        employerMpf: new Prisma.Decimal("0.00"),
        ec: new Prisma.Decimal("0.00"),
        loanAmount: new Prisma.Decimal((loanCents / 100).toFixed(2)),
        totalAmount: new Prisma.Decimal((loanCents / 100).toFixed(2)),
      };
    });
    if (totalCents !== amountDueCents) {
      return NextResponse.json({ error: "The employee total does not match Amount Due. Recheck the breakdown before saving." }, { status: 409 });
    }

    const updateLoanReport = () => getSssLoansPrisma().$transaction(async (transaction) => {
      const currentReport = await transaction.sssReport.findUnique({
        where: { id },
        select: { kind: true, amountDue: true, amountPaid: true, payDate: true },
      });
      if (!currentReport) return { status: "not-found" as const };
      if (currentReport.kind !== kind) return { status: "kind-mismatch" as const };
      if (!isSssReportPaidAndPosted({
        amountDue: currentReport.amountDue.toString(),
        amountPaid: currentReport.amountPaid?.toString() ?? null,
        payDate: currentReport.payDate,
      })) {
        return { status: "not-paid-and-posted" as const };
      }

      const report = await transaction.sssReport.update({
        where: { id },
        data: {
          kind,
          employerId,
          employerName: employer.name,
          employerAddress: employer.longAddress || employer.shortAddress,
          employerSssNumber: employer.sss,
          prn,
          applicableMonth,
          applicableYear,
          amountDue: new Prisma.Decimal((amountDueCents / 100).toFixed(2)),
          entries: { deleteMany: {}, create: entryData },
        },
        include: { entries: { orderBy: { employeeName: "asc" } } },
      });
      return { status: "updated" as const, report };
    });
    const updateContributionReport = () => getSssContributionsPrisma().$transaction(async (transaction) => {
      const currentReport = await transaction.sssReport.findUnique({
        where: { id },
        select: { kind: true, amountDue: true, amountPaid: true, payDate: true },
      });
      if (!currentReport) return { status: "not-found" as const };
      if (currentReport.kind !== kind) return { status: "kind-mismatch" as const };
      if (!isSssReportPaidAndPosted({
        amountDue: currentReport.amountDue.toString(),
        amountPaid: currentReport.amountPaid?.toString() ?? null,
        payDate: currentReport.payDate,
      })) {
        return { status: "not-paid-and-posted" as const };
      }

      const report = await transaction.sssReport.update({
        where: { id },
        data: {
          kind,
          employerId,
          employerName: employer.name,
          employerAddress: employer.longAddress || employer.shortAddress,
          employerSssNumber: employer.sss,
          prn,
          applicableMonth,
          applicableYear,
          amountDue: new Prisma.Decimal((amountDueCents / 100).toFixed(2)),
          entries: { deleteMany: {}, create: entryData },
        },
        include: { entries: { orderBy: { employeeName: "asc" } } },
      });
      return { status: "updated" as const, report };
    });
    const updateResult = kind === "LOAN" ? await updateLoanReport() : await updateContributionReport();
    if (updateResult.status === "not-found") return NextResponse.json({ error: "SSS report not found" }, { status: 404 });
    if (updateResult.status === "kind-mismatch") {
      return NextResponse.json({ error: "An SSS report cannot be changed to a different report type" }, { status: 409 });
    }
    if (updateResult.status === "not-paid-and-posted") {
      return NextResponse.json({ error: "Only paid and posted SSS reports can be updated" }, { status: 409 });
    }
    return NextResponse.json({ report: updateResult.report }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    if (error instanceof Error && (error.message.includes("valid SSS compensation") || error.message.includes("loan entry") || error.message.includes("Loan amount due"))) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    if (error && typeof error === "object" && "code" in error && error.code === "P2025") {
      return NextResponse.json({ error: "SSS report not found" }, { status: 404 });
    }
    console.error("Update SSS report error:", error);
    return NextResponse.json({ error: "Unable to update SSS report" }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  const access = await authorizeSssReports(request);
  if (access.error) return access.error;
  const id = Number((await params).id);
  if (!Number.isSafeInteger(id) || id <= 0) return NextResponse.json({ error: "Invalid SSS report id" }, { status: 400 });

  const payload: unknown = await request.json().catch(() => null);
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) return NextResponse.json({ error: "Invalid payment details" }, { status: 400 });
  const body = payload as Record<string, unknown>;
  const amountPaid = Number(body.amountPaid);
  const paymentType = typeof body.paymentType === "string" ? body.paymentType : "";
  const payDateText = typeof body.payDate === "string" ? body.payDate : "";
  const branch = typeof body.sssBranch === "string" ? body.sssBranch.trim() : "";
  const transactionReference = typeof body.transactionReference === "string" ? body.transactionReference.trim() : "";
  const payDate = /^\d{4}-\d{2}-\d{2}$/.test(payDateText) ? new Date(`${payDateText}T00:00:00.000Z`) : null;
  if (!Number.isFinite(amountPaid) || amountPaid <= 0 || amountPaid > 999_999_999.99
    || !paymentTypes.includes(paymentType) || !payDate || Number.isNaN(payDate.getTime())
    || payDate.toISOString().slice(0, 10) !== payDateText
    || !branch || !transactionReference || branch.length > 120 || transactionReference.length > 120) {
    return NextResponse.json({ error: "Enter a valid amount, payment type, pay date, branch, and transaction reference" }, { status: 400 });
  }

  try {
    const reportDatabase = await findSssReportDatabase(id);
    if (!reportDatabase) return NextResponse.json({ error: "SSS report not found" }, { status: 404 });
    const data = {
      amountPaid: new Prisma.Decimal(amountPaid.toFixed(2)),
      paymentType,
      payDate,
      sssBranch: branch,
      transactionReference,
    };
    let report;
    if (access.session?.role === "ADMIN") {
      report = await reportDatabase.sssReport.update({
        where: { id },
        data,
        include: { entries: { orderBy: { employeeName: "asc" } } },
      });
    } else {
      const result = await reportDatabase.sssReport.updateMany({ where: { id, amountPaid: null }, data });
      if (result.count === 0) {
        const exists = await reportDatabase.sssReport.findUnique({ where: { id }, select: { id: true } });
        return NextResponse.json(
          { error: exists ? "Admin access is required to edit recorded payment details" : "SSS report not found" },
          { status: exists ? 403 : 404 },
        );
      }
      report = await reportDatabase.sssReport.findUniqueOrThrow({
        where: { id },
        include: { entries: { orderBy: { employeeName: "asc" } } },
      });
    }
    const reportWithLoanReferences = report.kind === "LOAN"
      ? await getSssLoansPrisma().sssReport.findUniqueOrThrow({
        where: { id },
        include: { entries: { orderBy: { employeeName: "asc" } } },
      })
      : report;
    return NextResponse.json({ report: reportWithLoanReferences }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2025") {
      return NextResponse.json({ error: "SSS report not found" }, { status: 404 });
    }
    console.error("Update SSS payment error:", error);
    return NextResponse.json({ error: "Unable to record SSS payment" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, { params }: RouteContext) {
  const access = await authorizeSssReports(request);
  if (access.error) return access.error;
  if (access.session?.role !== "ADMIN") {
    return NextResponse.json({ error: "Admin access is required to delete SSS reports" }, { status: 403 });
  }

  const id = Number((await params).id);
  if (!Number.isSafeInteger(id) || id <= 0) return NextResponse.json({ error: "Invalid SSS report id" }, { status: 400 });

  try {
    const reportDatabase = await findSssReportDatabase(id);
    if (!reportDatabase) return NextResponse.json({ error: "SSS report not found" }, { status: 404 });
    await reportDatabase.sssReport.delete({ where: { id } });
    return new NextResponse(null, { status: 204, headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2025") {
      return NextResponse.json({ error: "SSS report not found" }, { status: 404 });
    }
    console.error("Delete SSS report error:", error);
    return NextResponse.json({ error: "Unable to delete SSS report" }, { status: 500 });
  }
}

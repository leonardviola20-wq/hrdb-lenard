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
import { toSssLoanTypeCode } from "@/lib/sssLoanTypes";
import { prisma } from "@/lib/prisma";
import { getSssContributionsPrisma, getSssLoansPrisma, getSssLoanReportsPrisma } from "@/lib/sssReportPrisma";
import { nextSssReportId } from "@/lib/sssReportIds";

type ReportEntryInput = { employeeId: number; sssLoanId?: unknown; loanId?: unknown; monthlySalaryCredit?: unknown; loanAmount?: unknown };

function formatEmployeeName(employee: { firstName: string; middleName: string | null; lastName: string }) {
  const middleInitial = employee.middleName?.trim().charAt(0);
  return `${employee.lastName}, ${employee.firstName}${middleInitial ? ` ${middleInitial.toLocaleUpperCase()}.` : ""}`;
}

function parseMoney(value: unknown) {
  if (typeof value !== "number" && typeof value !== "string") return null;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > 999_999_999.99) return null;
  return Math.round(parsed * 100);
}

function validEntries(value: unknown): value is ReportEntryInput[] {
  return Array.isArray(value) && value.length > 0 && value.length <= 3000 && value.every((entry) =>
    entry && typeof entry === "object" && Number.isSafeInteger(entry.employeeId) && entry.employeeId > 0,
  );
}

function contributionData(year: number, entry: ReportEntryInput) {
  const bracket = getSssContributionBracketForYear(year, Number(entry.monthlySalaryCredit));
  if (!bracket) return null;
  return {
    salaryRange: bracket.range,
    monthlySalaryCredit: new Prisma.Decimal(toSssMoney(bracket.monthlySalaryCredit)),
    employeeSs: new Prisma.Decimal(toSssMoney(bracket.employeeSs)),
    employerSs: new Prisma.Decimal(toSssMoney(bracket.employerSs)),
    employeeMpf: new Prisma.Decimal(toSssMoney(bracket.employeeMpf)),
    employerMpf: new Prisma.Decimal(toSssMoney(bracket.employerMpf)),
    ec: new Prisma.Decimal(toSssMoney(bracket.ec)),
    loanAmount: new Prisma.Decimal("0.00"),
    totalAmount: new Prisma.Decimal(toSssMoney(bracket.total)),
    totalCents: Math.round(bracket.total * 100),
  };
}

export async function GET(request: NextRequest) {
  const access = await authorizeSssReports(request);
  if (access.error) return access.error;
  const employerId = Number(request.nextUrl.searchParams.get("employerId"));
  if (!Number.isSafeInteger(employerId) || employerId <= 0) {
    return NextResponse.json({ error: "Select an employer to load SSS reports" }, { status: 400 });
  }
  try {
    if (request.nextUrl.searchParams.get("view") === "summary") {
      const reports = await getSssContributionsPrisma().sssReport.findMany({
        where: { employerId, kind: "CONTRIBUTION" },
        select: { id: true, applicableMonth: true, applicableYear: true, amountDue: true, amountPaid: true, payDate: true },
      });
      return NextResponse.json({ reports }, { headers: { "Cache-Control": "private, no-store" } });
    }
    if (request.nextUrl.searchParams.get("view") === "payments") {
      const kind = request.nextUrl.searchParams.get("kind");
      if (kind !== "CONTRIBUTION" && kind !== "LOAN") {
        return NextResponse.json({ error: "Select a valid SSS report type" }, { status: 400 });
      }
      const payments = kind === "LOAN"
        ? await getSssLoanReportsPrisma().sssReport.findMany({
          where: { employerId, kind, payDate: { not: null }, amountPaid: { not: null } },
          select: { id: true, applicableMonth: true, applicableYear: true, amountDue: true, amountPaid: true, payDate: true },
          orderBy: [{ payDate: "desc" }, { id: "desc" }],
          take: 8,
        })
        : await getSssContributionsPrisma().sssReport.findMany({
        where: { employerId, kind, payDate: { not: null }, amountPaid: { not: null } },
        select: {
          id: true,
          applicableMonth: true,
          applicableYear: true,
          amountDue: true,
          amountPaid: true,
          payDate: true,
        },
        orderBy: [{ payDate: "desc" }, { id: "desc" }],
        take: request.nextUrl.searchParams.get("limit") === "12" ? 12 : 8,
        });
      return NextResponse.json({ payments }, { headers: { "Cache-Control": "private, no-store" } });
    }
    const requestedKind = request.nextUrl.searchParams.get("kind");
    if (requestedKind && requestedKind !== "CONTRIBUTION" && requestedKind !== "LOAN") {
      return NextResponse.json({ error: "Select a valid SSS report type" }, { status: 400 });
    }
    const employer = await prisma.employer.findUnique({
      where: { id: employerId },
      select: { id: true, name: true, sss: true, shortAddress: true, longAddress: true },
    });
    if (!employer) return NextResponse.json({ error: "Employer not found" }, { status: 404 });
    const [contributionReports, loanReports] = await Promise.all([
      requestedKind === "LOAN"
        ? Promise.resolve([])
        : getSssContributionsPrisma().sssReport.findMany({
          where: { employerId, kind: "CONTRIBUTION" },
          orderBy: [{ employerName: "asc" }, { applicableYear: "desc" }, { applicableMonth: "desc" }, { createdAt: "desc" }],
          include: { entries: { orderBy: { employeeName: "asc" } } },
        }),
      requestedKind === "CONTRIBUTION"
        ? Promise.resolve([])
        : getSssLoansPrisma().sssReport.findMany({
          where: { employerId, kind: "LOAN" },
          orderBy: [{ employerName: "asc" }, { applicableYear: "desc" }, { applicableMonth: "desc" }, { createdAt: "desc" }],
          include: { entries: { orderBy: { employeeName: "asc" } } },
        }),
    ]);
    const loanIds = [...new Set(loanReports.flatMap((report) =>
      report.entries.flatMap((entry) => entry.sssLoanId === null ? [] : [entry.sssLoanId]),
    ))];
    const loanListIds = [...new Set(loanReports.flatMap((report) =>
      report.entries.flatMap((entry) => entry.loanId === null ? [] : [entry.loanId]),
    ))];
    const [loans, loanListLoans] = await Promise.all([
      loanIds.length
        ? getSssLoansPrisma().sssLoan.findMany({
        where: { id: { in: loanIds } },
        select: { id: true, loanType: true, loanDate: true },
      })
        : Promise.resolve([]),
      loanListIds.length
        ? getSssLoansPrisma().loan.findMany({
          where: { id: { in: loanListIds }, provider: "SSS" },
          select: { id: true, loanType: true, loanDate: true },
        })
        : Promise.resolve([]),
    ]);
    const loanTypeById = new Map(loans.map((loan) => [loan.id, loan.loanType]));
    const loanDateById = new Map(loans.map((loan) => [loan.id, loan.loanDate.toISOString().slice(0, 10)]));
    const loanListTypeById = new Map(loanListLoans.map((loan) => [loan.id, loan.loanType]));
    const loanListDateById = new Map(loanListLoans.map((loan) => [loan.id, loan.loanDate?.toISOString().slice(0, 10) ?? null]));
    const loanReportsWithType = loanReports.map((report) => ({
      ...report,
      entries: report.entries.map((entry) => {
        const loanType = entry.loanId !== null
          ? loanListTypeById.get(entry.loanId)
          : entry.sssLoanId === null ? null : loanTypeById.get(entry.sssLoanId);
        const loanDate = entry.loanId !== null
          ? loanListDateById.get(entry.loanId) ?? null
          : entry.sssLoanId === null ? null : loanDateById.get(entry.sssLoanId) ?? null;
        return { ...entry, loanType: toSssLoanTypeCode(loanType), loanDate };
      }),
    }));
    const combinedReports = [...contributionReports, ...loanReportsWithType].sort((left, right) =>
      left.employerName.localeCompare(right.employerName)
      || right.applicableYear - left.applicableYear
      || right.applicableMonth - left.applicableMonth
      || right.createdAt.getTime() - left.createdAt.getTime(),
    );
    const creatorIds = [...new Set(combinedReports.flatMap((report) => report.createdBy === null ? [] : [report.createdBy]))];
    const creators = creatorIds.length
      ? await prisma.user.findMany({ where: { id: { in: creatorIds } }, select: { id: true, name: true, email: true } })
      : [];
    const creatorById = new Map(creators.map((creator) => [creator.id, { name: creator.name, email: creator.email }]));
    const reports = combinedReports.map((report) => ({
      ...report,
      creator: report.createdBy === null ? null : creatorById.get(report.createdBy) ?? null,
    }));
    return NextResponse.json({
      employer: {
        id: employer.id,
        name: employer.name,
        providerNumber: employer.sss,
        address: employer.longAddress || employer.shortAddress,
      },
      reports,
      canEditPayments: access.session?.role === "ADMIN",
    }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("Load SSS reports error:", error);
    return NextResponse.json({ error: "Unable to load SSS reports" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const access = await authorizeSssReports(request);
  if (access.error) return access.error;
  const payload: unknown = await request.json().catch(() => null);
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return NextResponse.json({ error: "Invalid SSS report" }, { status: 400 });
  }
  const body = payload as Record<string, unknown>;
  const kind: "CONTRIBUTION" | "LOAN" | null = body.kind === "CONTRIBUTION" || body.kind === "LOAN" ? body.kind : null;
  const draftId = body.draftId === undefined || body.draftId === null ? null : Number(body.draftId);
  const creatorId = access.session?.id;
  const employerId = Number(body.employerId);
  const month = Number(body.applicableMonth);
  const year = Number(body.applicableYear);
  const prn = typeof body.prn === "string" ? body.prn.trim() : "";
  const amountDueCents = parseMoney(body.amountDue);
  if (!kind
    || (draftId !== null && (!Number.isSafeInteger(draftId) || draftId <= 0 || !Number.isSafeInteger(creatorId)))
    || !Number.isSafeInteger(employerId) || employerId <= 0
    || !Number.isInteger(month) || month < 1 || month > 12
    || !Number.isInteger(year) || year < 2023 || year > 2200
    || !prn || prn.length > 80 || amountDueCents === null
    || !validEntries(body.entries)) {
    return NextResponse.json({ error: "Complete the report details and add at least one valid employee entry" }, { status: 400 });
  }

  const employeeIds = body.entries.map((entry) => entry.employeeId);
  const uniqueEmployeeIds = [...new Set(employeeIds)];
  const loanReferences = body.entries.map(parseSssReportLoanReference);
  const validLoanReferences = loanReferences.filter((reference) => reference !== null);
  const loanReferenceKeys = validLoanReferences.map(sssReportLoanReferenceKey);
  const sssLoanIds = validLoanReferences.flatMap((reference) => reference.source === "SSS_LOAN" ? [reference.id] : []);
  const loanListIds = validLoanReferences.flatMap((reference) => reference.source === "LOAN_LIST" ? [reference.id] : []);
  if (kind === "CONTRIBUTION" && new Set(employeeIds).size !== employeeIds.length) {
    return NextResponse.json({ error: "An employee can only be added once to a report" }, { status: 400 });
  }
  if (kind === "LOAN" && (validLoanReferences.length !== body.entries.length
    || new Set(loanReferenceKeys).size !== loanReferenceKeys.length)) {
    return NextResponse.json({ error: "Each loan report row must reference a unique saved loan account" }, { status: 400 });
  }

  try {
    const [employer, employees, loans, loanListLoans] = await Promise.all([
      prisma.employer.findUnique({
        where: { id: employerId },
        select: { id: true, name: true, shortAddress: true, longAddress: true, sss: true },
      }),
      prisma.employee.findMany({
        where: { id: { in: uniqueEmployeeIds } },
        select: {
          id: true,
          employeeCode: true,
          firstName: true,
          middleName: true,
          lastName: true,
          sssNumber: true,
          status: true,
          employerId: true,
          employer: { select: { name: true } },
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
    const entryData = body.entries.map((entry, index) => {
      const employee = employeeById.get(entry.employeeId)!;
      if (kind === "CONTRIBUTION") {
        const values = contributionData(year, entry);
        if (!values) throw new Error("Each employee must have a valid SSS compensation range");
        const { totalCents: contributionTotalCents, ...data } = values;
        totalCents += contributionTotalCents;
        return { ...data, employeeId: employee.id, employeeCode: employee.employeeCode, employeeName: formatEmployeeName(employee), employeeSssNumber: employee.sssNumber, employeeEmployerId: employee.employerId, employeeEmployerName: employee.employer?.name ?? null };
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
          throw new Error("Each loan entry must reference a saved loan account belonging to the selected employee");
        }
        sssLoanId = loan.id;
        loanAccountNumber = loan.loanAccountNumber;
      } else {
        const loan = loanListById.get(reference.id);
        if (!isSssLoanListAccountLinkedToReportEmployee(loan, employee.id)) {
          throw new Error("Each loan entry must reference a saved SSS loan account belonging to the selected employee");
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

    const reportId = await nextSssReportId();
    const createReportInLoanDatabase = () => getSssLoansPrisma().$transaction(async (transaction) => {
      const reportPeriodKey = kind === "LOAN"
        ? `sss-loan-report:${employerId}:${year}:${month}`
        : `sss-contribution-report:${employerId}:${year}:${month}`;
      await transaction.$queryRaw`WITH report_period_lock AS MATERIALIZED (SELECT pg_advisory_xact_lock(hashtext(${reportPeriodKey})::bigint)) SELECT TRUE FROM report_period_lock`;
      const duplicate = await transaction.sssReport.findFirst({
        where: { kind, employerId, applicableMonth: month, applicableYear: year },
        select: { id: true },
      });
      if (duplicate) throw new Error(kind === "LOAN" ? "SSS_LOAN_REPORT_DUPLICATE" : "SSS_CONTRIBUTION_REPORT_DUPLICATE");
      // SSS issues one PRN per payment; the same PRN cannot be reported twice for this employer.
      const duplicatePrn = await transaction.sssReport.findFirst({
        where: { kind, employerId, prn: { equals: prn, mode: "insensitive" } },
        select: { id: true },
      });
      if (duplicatePrn) throw new Error("SSS_REPORT_PRN_DUPLICATE");
      const saved = await transaction.sssReport.create({
        data: {
          id: reportId,
          kind,
          employerId,
          employerName: employer.name,
          employerAddress: employer.longAddress || employer.shortAddress,
          employerSssNumber: employer.sss,
          prn,
          applicableMonth: month,
          applicableYear: year,
          amountDue: new Prisma.Decimal((amountDueCents / 100).toFixed(2)),
          createdBy: creatorId ?? null,
          entries: { create: entryData },
        },
        include: { entries: { orderBy: { employeeName: "asc" } } },
      });
      if (draftId !== null) {
        const deletedDraft = await transaction.sssReportDraft.deleteMany({ where: { id: draftId, continuedBy: creatorId } });
        if (deletedDraft.count === 0) throw new Error("SSS_DRAFT_NOT_FOUND");
      }
      return saved;
    });
    const createReportInContributionDatabase = () => getSssContributionsPrisma().$transaction(async (transaction) => {
      const reportPeriodKey = `sss-contribution-report:${employerId}:${year}:${month}`;
      await transaction.$queryRaw`WITH report_period_lock AS MATERIALIZED (SELECT pg_advisory_xact_lock(hashtext(${reportPeriodKey})::bigint)) SELECT TRUE FROM report_period_lock`;
      const duplicate = await transaction.sssReport.findFirst({
        where: { kind, employerId, applicableMonth: month, applicableYear: year },
        select: { id: true },
      });
      if (duplicate) throw new Error("SSS_CONTRIBUTION_REPORT_DUPLICATE");
      const duplicatePrn = await transaction.sssReport.findFirst({
        where: { kind, employerId, prn: { equals: prn, mode: "insensitive" } },
        select: { id: true },
      });
      if (duplicatePrn) throw new Error("SSS_REPORT_PRN_DUPLICATE");
      const saved = await transaction.sssReport.create({
        data: {
          id: reportId,
          kind,
          employerId,
          employerName: employer.name,
          employerAddress: employer.longAddress || employer.shortAddress,
          employerSssNumber: employer.sss,
          prn,
          applicableMonth: month,
          applicableYear: year,
          amountDue: new Prisma.Decimal((amountDueCents / 100).toFixed(2)),
          createdBy: creatorId ?? null,
          entries: { create: entryData },
        },
        include: { entries: { orderBy: { employeeName: "asc" } } },
      });
      if (draftId !== null) {
        const deletedDraft = await transaction.sssReportDraft.deleteMany({ where: { id: draftId, continuedBy: creatorId } });
        if (deletedDraft.count === 0) throw new Error("SSS_DRAFT_NOT_FOUND");
      }
      return saved;
    });
    const report = kind === "LOAN"
      ? await createReportInLoanDatabase()
      : await createReportInContributionDatabase();
    const creator = creatorId === undefined ? null : await prisma.user.findUnique({
      where: { id: creatorId },
      select: { name: true, email: true },
    });
    return NextResponse.json({ report: { ...report, creator }, }, { status: 201, headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    if (error instanceof Error && error.message === "SSS_DRAFT_NOT_FOUND") {
      return NextResponse.json({ error: "SSS report draft not found" }, { status: 404 });
    }
    if (error instanceof Error && error.message === "SSS_LOAN_REPORT_DUPLICATE") {
      return NextResponse.json({ error: "A Loan report already exists for this employer and applicable month. Edit the existing report instead." }, { status: 409 });
    }
    if (error instanceof Error && error.message === "SSS_REPORT_PRN_DUPLICATE") {
      return NextResponse.json({ error: `A ${kind === "LOAN" ? "Loan" : "Contribution"} report with PRN ${prn} already exists for this employer.` }, { status: 409 });
    }
    if (error instanceof Error && error.message === "SSS_CONTRIBUTION_REPORT_DUPLICATE") {
      return NextResponse.json({ error: "A Contribution report already exists for this employer and applicable month. Edit the existing report instead." }, { status: 409 });
    }
    if (error instanceof Error && (error.message.includes("valid SSS compensation") || error.message.includes("loan entry") || error.message.includes("Loan amount due"))) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error("Create SSS report error:", error);
    return NextResponse.json({ error: "Unable to save SSS report" }, { status: 500 });
  }
}

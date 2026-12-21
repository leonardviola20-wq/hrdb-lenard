import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { authorizeSssReports } from "@/lib/sssReportAccess";
import { calculateSssLoanOutstandingBalanceCents, calculateSssLoanPaymentAmountCents, getSssLoanReportTiming, parseSssLoanDateOnly } from "@/lib/sssLoanBalance";
import { isSssLoanType, toSssLoanTypeCode } from "@/lib/sssLoanTypes";
import { prisma } from "@/lib/prisma";
import { getSssLoansPrisma } from "@/lib/sssReportPrisma";
import { normalizeSssLoanAccountNumber } from "@/lib/sssReportLoanEntry";

const parseMoneyCents = (value: unknown) => {
  if (typeof value !== "number" && typeof value !== "string") return null;
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount <= 0 || amount > 999_999_999.99) return null;
  return Math.round(amount * 100);
};

const decimalToCents = (value: { toString(): string }) => Math.round(Number(value.toString()) * 100);
const centsToMoney = (value: number) => (value / 100).toFixed(2);

function formatEmployeeName(employee: { firstName: string; middleName: string | null; lastName: string }) {
  const middleInitial = employee.middleName?.trim().charAt(0);
  return `${employee.lastName}, ${employee.firstName}${middleInitial ? ` ${middleInitial.toLocaleUpperCase()}.` : ""}`;
}

async function loadReportEntryLoanAccounts() {
  try {
    const loansDb = getSssLoansPrisma();
    const [loanListRows, sssLoanRows] = await Promise.all([
      loansDb.loan.findMany({
        where: { provider: "SSS", employeeId: { not: null } },
        orderBy: [{ employeeId: "asc" }, { loanAccountNumber: "asc" }],
      }),
      loansDb.sssLoan.findMany({
        where: { employeeId: { not: null } },
        orderBy: [{ employeeName: "asc" }, { loanAccountNumber: "asc" }],
      }),
    ]);
    const employeeIds = [...new Set([
      ...loanListRows.flatMap((loan) => loan.employeeId === null ? [] : [loan.employeeId]),
      ...sssLoanRows.flatMap((loan) => loan.employeeId === null ? [] : [loan.employeeId]),
    ])];
    const employees = await prisma.employee.findMany({
      where: { id: { in: employeeIds } },
      select: {
        id: true,
        employeeCode: true,
        firstName: true,
        middleName: true,
        lastName: true,
        sssNumber: true,
        employerId: true,
        employer: { select: { name: true } },
      },
    });
    const employeeById = new Map(employees.map((employee) => [employee.id, employee]));
    const loanListOptions = loanListRows.flatMap((loan) => {
      if (loan.employeeId === null) return [];
      const employee = employeeById.get(loan.employeeId);
      if (!employee || !loan.loanAccountNumber.trim()) return [];
      return [{
        key: `loan:${loan.id}`,
        loanId: loan.id,
        sssLoanId: null,
        employeeId: employee.id,
        employeeCode: employee.employeeCode,
        employeeName: formatEmployeeName(employee),
        employeeSssNumber: employee.sssNumber,
        employeeEmployerId: employee.employerId,
        employeeEmployerName: employee.employer?.name ?? null,
        loanAccountNumber: loan.loanAccountNumber,
        loanType: toSssLoanTypeCode(loan.loanType),
        loanDate: loan.loanDate?.toISOString().slice(0, 10) ?? null,
        loanAmount: loan.totalAmount?.toString() ?? null,
        monthlyAmortization: loan.monthlyAmortization.toString(),
        monthlyPayment: loan.monthlyAmortization.toString(),
        status: loan.status,
      }];
    });
    const asOfDate = new Date();
    const sssLoanOptions = sssLoanRows.flatMap((loan) => {
      if (loan.employeeId === null) return [];
      const employee = employeeById.get(loan.employeeId);
      if (!employee || !loan.loanAccountNumber.trim()) return [];
      const loanType = toSssLoanTypeCode(loan.loanType);
      const monthlyPaymentCents = calculateSssLoanPaymentAmountCents(
        decimalToCents(loan.monthlyAmortization),
        loan.loanDate,
        asOfDate,
        loanType ?? "S",
      );
      return [{
        key: `sss:${loan.id}`,
        loanId: null,
        sssLoanId: loan.id,
        employeeId: employee.id,
        employeeCode: employee.employeeCode,
        employeeName: formatEmployeeName(employee),
        employeeSssNumber: employee.sssNumber,
        employeeEmployerId: employee.employerId,
        employeeEmployerName: employee.employer?.name ?? null,
        loanAccountNumber: loan.loanAccountNumber,
        loanType,
        loanDate: loan.loanDate.toISOString().slice(0, 10),
        loanAmount: loan.loanAmount?.toString() ?? null,
        monthlyAmortization: loan.monthlyAmortization.toString(),
        monthlyPayment: centsToMoney(monthlyPaymentCents),
        status: loan.status,
      }];
    });
    const seenAccountNumbers = new Set<string>();
    const loanAccounts = [...loanListOptions, ...sssLoanOptions].filter((loan) => {
      const accountKey = normalizeSssLoanAccountNumber(loan.loanAccountNumber);
      if (!accountKey || seenAccountNumbers.has(accountKey)) return false;
      seenAccountNumbers.add(accountKey);
      return true;
    }).sort((left, right) =>
      left.employeeName.localeCompare(right.employeeName)
      || left.loanAccountNumber.localeCompare(right.loanAccountNumber),
    );
    return NextResponse.json({ loanAccounts }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("Load report-entry SSS loan accounts error:", error);
    return NextResponse.json({ error: "Unable to load SSS loan accounts" }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  const access = await authorizeSssReports(request);
  if (access.error) return access.error;
  if (request.nextUrl.searchParams.get("forReportEntryPicker") === "true") {
    return loadReportEntryLoanAccounts();
  }
  const requestedEmployerId = request.nextUrl.searchParams.get("employerId");
  const employerId = requestedEmployerId === null ? null : Number(requestedEmployerId);
  const requestedMonth = request.nextUrl.searchParams.get("month");
  const requestedYear = request.nextUrl.searchParams.get("year");
  const forReport = request.nextUrl.searchParams.get("forReport") === "true";
  const forLoanEntry = request.nextUrl.searchParams.get("forLoanEntry") === "true";
  const forReportEntry = request.nextUrl.searchParams.get("forReportEntry") === "true";
  const forLoanStatusReport = request.nextUrl.searchParams.get("forLoanStatusReport") === "true";
  const applicableMonth = requestedMonth === null ? null : Number(requestedMonth);
  const applicableYear = requestedYear === null ? null : Number(requestedYear);
  if (employerId !== null && (!Number.isSafeInteger(employerId) || employerId <= 0)) {
    return NextResponse.json({ error: "Select a valid employer to view SSS loans" }, { status: 400 });
  }
  if ((requestedMonth === null) !== (requestedYear === null)
    || (applicableMonth !== null && (!Number.isInteger(applicableMonth) || applicableMonth < 1 || applicableMonth > 12))
    || (applicableYear !== null && (!Number.isInteger(applicableYear) || applicableYear < 2000 || applicableYear > 2200))) {
    return NextResponse.json({ error: "Select a valid applicable month and year" }, { status: 400 });
  }
  if (forReportEntry && (!forLoanEntry || applicableMonth === null || applicableYear === null)) {
    return NextResponse.json({ error: "A valid report month and year are required for eligible loan entries" }, { status: 400 });
  }
  if (forLoanStatusReport && (employerId === null || applicableMonth === null || applicableYear === null)) {
    return NextResponse.json({ error: "Select an employer and valid month and year to view the loan report" }, { status: 400 });
  }

  try {
    const employer = employerId === null
      ? null
      : await prisma.employer.findUnique({ where: { id: employerId }, select: { name: true } });
    if (employerId !== null && !employer) return NextResponse.json({ error: "Employer not found" }, { status: 404 });
    const loans = await getSssLoansPrisma().sssLoan.findMany({
      where: employerId === null ? undefined : { employerId },
      orderBy: [{ employeeName: "asc" }, { loanAccountNumber: "asc" }],
    });
    const employerIds = [...new Set(loans.map((loan) => loan.employerId))];
    const employeeIds = [...new Set(loans.flatMap((loan) => loan.employeeId === null ? [] : [loan.employeeId]))];
    const [employers, employees] = await Promise.all([
      prisma.employer.findMany({ where: { id: { in: employerIds } }, select: { id: true, name: true } }),
      prisma.employee.findMany({
        where: { id: { in: employeeIds } },
        select: { id: true, employerId: true, status: true, sssNumber: true, employer: { select: { name: true } } },
      }),
    ]);
    const employerById = new Map(employers.map((row) => [row.id, row]));
    if (employerById.size !== employerIds.length) {
      throw new Error("An SSS loan account references an employer that is missing from the central HR database.");
    }
    const employeeById = new Map(employees.map((row) => [row.id, row]));
    const loansWithHr = loans.map((loan) => ({
      ...loan,
      employer: { name: employerById.get(loan.employerId)!.name },
      employee: loan.employeeId === null ? null : employeeById.get(loan.employeeId) ?? null,
    }));
    const asOfDate = applicableMonth !== null && applicableYear !== null
      ? new Date(Date.UTC(applicableYear, applicableMonth - 1, 1))
      : new Date();
    const outstandingLoans = loansWithHr.flatMap((loan) => {
      const outstandingBalanceCents = calculateSssLoanOutstandingBalanceCents(
        loan.loanAmount === null ? null : decimalToCents(loan.loanAmount),
      );
      const monthlyPaymentCents = calculateSssLoanPaymentAmountCents(
        decimalToCents(loan.monthlyAmortization),
        loan.loanDate,
        asOfDate,
        isSssLoanType(loan.loanType) ? loan.loanType : "S",
      );
      const reportTiming = forReportEntry && isSssLoanType(loan.loanType)
        ? getSssLoanReportTiming({
          status: loan.status,
          employeeStatus: loan.employee?.status ?? null,
          loanDate: loan.loanDate,
          loanType: loan.loanType,
        }, asOfDate)
        : null;
      const isVisible = forLoanStatusReport
        ? true
        : forReportEntry
        ? loan.employeeId !== null && reportTiming !== null
        : forLoanEntry
          ? loan.status === "ACTIVE" && loan.employeeId !== null
        : forReport
          ? loan.status === "ACTIVE" && loan.employeeId !== null && monthlyPaymentCents > 0
          : true;
      return isVisible
        ? [{
          ...loan,
          employerName: loan.employer.name,
          employeeEmployerId: loan.employee?.employerId ?? null,
          employeeEmployerName: loan.employee?.employer?.name ?? null,
          ...(forLoanStatusReport ? { employeeStatus: loan.employee?.status ?? null } : {}),
          employeeSssNumber: null,
          outstandingBalance: outstandingBalanceCents === null ? null : centsToMoney(outstandingBalanceCents),
          monthlyPayment: centsToMoney(monthlyPaymentCents),
          ...(forReportEntry ? { reportTiming } : {}),
        }]
        : [];
    });
    const loansWithSssNumbers = outstandingLoans.map((loan) => ({
      ...loan,
      employeeSssNumber: loan.employee?.sssNumber ?? null,
    }));
    return NextResponse.json({
      employerName: employer?.name ?? "All employers",
      canManageLoans: access.session?.role === "ADMIN" || access.session?.role === "SUPER_USER",
      loans: loansWithSssNumbers,
    }, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    console.error("Load SSS loans error:", error);
    return NextResponse.json({ error: "Unable to load outstanding SSS loans" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const access = await authorizeSssReports(request);
  if (access.error) return access.error;
  const payload: unknown = await request.json().catch(() => null);
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return NextResponse.json({ error: "Invalid SSS loan" }, { status: 400 });
  }
  const body = payload as Record<string, unknown>;
  const employerId = Number(body.employerId);
  const employeeId = Number(body.employeeId);
  const loanAccountNumber = typeof body.loanAccountNumber === "string" ? body.loanAccountNumber.trim() : "";
  const loanAccountNumberKey = loanAccountNumber.toUpperCase();
  const transactionNumber = typeof body.transactionNumber === "string" ? body.transactionNumber.trim() : "";
  const loanType = body.loanType;
  const loanDate = parseSssLoanDateOnly(body.loanDate);
  const hasLoanAmount = body.loanAmount !== undefined && body.loanAmount !== null && body.loanAmount !== "";
  const loanAmountCents = hasLoanAmount ? parseMoneyCents(body.loanAmount) : null;
  const monthlyAmortizationCents = parseMoneyCents(body.monthlyAmortization);

  if (!Number.isSafeInteger(employerId) || employerId <= 0
    || !Number.isSafeInteger(employeeId) || employeeId <= 0
    || !loanAccountNumber || loanAccountNumber.length > 80
    || transactionNumber.length > 80
    || (body.transactionNumber !== undefined && body.transactionNumber !== null && typeof body.transactionNumber !== "string")
    || !isSssLoanType(loanType)
    || !loanDate
    || (hasLoanAmount && loanAmountCents === null) || monthlyAmortizationCents === null) {
    return NextResponse.json({ error: "Complete the required SSS loan details with valid dates and positive monthly amortization" }, { status: 400 });
  }

  try {
    const [employer, employee] = await Promise.all([
      prisma.employer.findUnique({ where: { id: employerId }, select: { id: true } }),
      prisma.employee.findUnique({
        where: { id: employeeId },
        select: {
          id: true,
          employeeCode: true,
          firstName: true,
          middleName: true,
          lastName: true,
          biometricNo: true,
        },
      }),
    ]);
    if (!employer) return NextResponse.json({ error: "Employer not found" }, { status: 404 });
    if (!employee) return NextResponse.json({ error: "Employee not found" }, { status: 404 });
    const biometricNo = employee.biometricNo?.trim();
    if (!biometricNo) {
      return NextResponse.json({ error: "The selected employee must have a Biometric Number on their employee record" }, { status: 400 });
    }

    const middleInitial = employee.middleName?.trim().charAt(0);
    const loan = await getSssLoansPrisma().$transaction(async (transaction) => {
      await transaction.$queryRaw`WITH loan_account_lock AS MATERIALIZED (SELECT pg_advisory_xact_lock(hashtext(${loanAccountNumberKey})::bigint)) SELECT TRUE FROM loan_account_lock`;
      const duplicate = await transaction.sssLoan.findFirst({
        where: { loanAccountNumber: { equals: loanAccountNumber, mode: "insensitive" } },
        select: { id: true },
      });
      if (duplicate) return null;
      return transaction.sssLoan.create({
        data: {
          employerId,
          employeeId,
          employeeName: `${employee.lastName}, ${employee.firstName}${middleInitial ? ` ${middleInitial.toLocaleUpperCase()}.` : ""}`,
          employeeCode: employee.employeeCode,
          biometricNo,
          loanAccountNumber,
          transactionNumber: transactionNumber || null,
          loanType,
          loanDate,
          loanAmount: loanAmountCents === null ? null : centsToMoney(loanAmountCents),
          monthlyAmortization: centsToMoney(monthlyAmortizationCents),
        },
      });
    });
    if (!loan) return NextResponse.json({ error: "This Loan Account Number already exists" }, { status: 409 });
    const outstandingBalanceCents = calculateSssLoanOutstandingBalanceCents(
      loanAmountCents,
    );
    return NextResponse.json({
      loan,
      outstandingBalance: outstandingBalanceCents === null ? null : centsToMoney(outstandingBalanceCents),
    }, { status: 201 });
  } catch (error) {
    console.error("Create SSS loan error:", error);
    return NextResponse.json({ error: "Unable to save the SSS loan" }, { status: 500 });
  }
}

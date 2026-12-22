import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { Prisma } from "@prisma/client";
import { authorizeSssReports } from "@/lib/sssReportAccess";
import { getSssContributionBracketForYear } from "@/lib/sssContributionTable";
import {
  hasSssReportLoanReference,
  isLoanAccountLinkedToReportEmployee,
  isSssLoanListAccountLinkedToReportEmployee,
  normalizeSssLoanAccountNumber,
  parseSssReportLoanReference,
  sssReportLoanReferenceKey,
} from "@/lib/sssReportLoanEntry";
import { prisma } from "@/lib/prisma";
import { getSssContributionsPrisma, getSssLoansPrisma, getSssLoanReportsPrisma, findSssDraftDatabase } from "@/lib/sssReportPrisma";
import { nextSssReportDraftId } from "@/lib/sssReportIds";
import { describeDuplicateSssDraft, isSameSssDraft } from "@/lib/sssReportDraftDuplicate";
import { monthNames } from "@/components/payments/sss/reports/shared/format";

function employeeName(employee: { firstName: string; middleName: string | null; lastName: string }) {
  const middleInitial = employee.middleName?.trim().charAt(0);
  return `${employee.lastName}, ${employee.firstName}${middleInitial ? ` ${middleInitial.toLocaleUpperCase()}.` : ""}`;
}

export async function GET(request: NextRequest) {
  const access = await authorizeSssReports(request);
  if (access.error) return access.error;
  const userId = access.session?.id;
  if (typeof userId !== "number" || !Number.isSafeInteger(userId)) return NextResponse.json({ error: "Invalid user session" }, { status: 401 });
  const employerId = Number(request.nextUrl.searchParams.get("employerId"));
  if (!Number.isSafeInteger(employerId) || employerId <= 0) {
    return NextResponse.json({ error: "Select an employer to load SSS report drafts" }, { status: 400 });
  }
  try {
    const claimExpiry = new Date(Date.now() - 60 * 60 * 1000);
    const [contributionDrafts, loanDrafts] = await Promise.all([
      getSssContributionsPrisma().sssReportDraft.findMany({
        where: { employerId, OR: [{ continuedBy: null }, { continuedAt: { lt: claimExpiry } }, { continuedBy: userId }] },
        orderBy: { updatedAt: "desc" },
      }),
      getSssLoanReportsPrisma().sssReportDraft.findMany({
        where: { employerId, OR: [{ continuedBy: null }, { continuedAt: { lt: claimExpiry } }, { continuedBy: userId }] },
        orderBy: { updatedAt: "desc" },
      }),
    ]);
    const drafts = [...contributionDrafts, ...loanDrafts].sort((left, right) => right.updatedAt.getTime() - left.updatedAt.getTime());
    return NextResponse.json({ drafts }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("Load SSS report drafts error:", error);
    return NextResponse.json({ error: "Unable to load SSS report drafts" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const access = await authorizeSssReports(request);
  if (access.error) return access.error;
  const userId = access.session?.id;
  if (typeof userId !== "number" || !Number.isSafeInteger(userId)) return NextResponse.json({ error: "Invalid user session" }, { status: 401 });

  const payload: unknown = await request.json().catch(() => null);
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) return NextResponse.json({ error: "Invalid SSS report draft" }, { status: 400 });
  const body = payload as Record<string, unknown>;
  const kind = body.kind === "CONTRIBUTION" || body.kind === "LOAN" ? body.kind : null;
  const draftId = body.id === undefined || body.id === null ? null : Number(body.id);
  const employerId = body.employerId === undefined || body.employerId === null || body.employerId === "" ? null : Number(body.employerId);
  const month = Number(body.applicableMonth);
  const year = Number(body.applicableYear);
  const prn = typeof body.prn === "string" ? body.prn.trim().slice(0, 80) : "";
  const amountDue = typeof body.amountDue === "string" ? body.amountDue.slice(0, 32) : "";
  const rawEntries = Array.isArray(body.entries) ? body.entries : [];
  const release = body.release === true;

  if (!kind || (draftId !== null && (!Number.isSafeInteger(draftId) || draftId <= 0))
    || (employerId !== null && (!Number.isSafeInteger(employerId) || employerId <= 0))
    || !Number.isInteger(month) || month < 1 || month > 12
    || !Number.isInteger(year) || year < 2023 || year > 2200
    || !prn || prn.length > 80 || rawEntries.length > 3000) {
    return NextResponse.json({ error: "Invalid SSS report draft details" }, { status: 400 });
  }

  const parsedEntries = rawEntries.map((entry) => entry && typeof entry === "object" ? entry as Record<string, unknown> : {});
  const employeeIds = parsedEntries.map((entry) => Number(entry.employeeId));
  const uniqueEmployeeIds = [...new Set(employeeIds)];
  const loanReferences = parsedEntries.map(parseSssReportLoanReference);
  const hasLoanReference = parsedEntries.map(hasSssReportLoanReference);
  const hasAccountRows = kind === "LOAN" && hasLoanReference.some(Boolean);
  const validLoanReferences = loanReferences.filter((reference) => reference !== null);
  const loanReferenceKeys = validLoanReferences.map(sssReportLoanReferenceKey);
  const sssLoanIds = validLoanReferences.flatMap((reference) => reference.source === "SSS_LOAN" ? [reference.id] : []);
  const loanListIds = validLoanReferences.flatMap((reference) => reference.source === "LOAN_LIST" ? [reference.id] : []);
  if (employeeIds.some((id) => !Number.isSafeInteger(id) || id <= 0)
    || (kind === "CONTRIBUTION" && new Set(employeeIds).size !== employeeIds.length)
    || (kind === "LOAN" && (hasAccountRows
      ? hasLoanReference.some((hasReference, index) => hasReference && loanReferences[index] === null)
        || validLoanReferences.length !== parsedEntries.length
        || new Set(loanReferenceKeys).size !== loanReferenceKeys.length
      : new Set(employeeIds).size !== employeeIds.length))) {
    return NextResponse.json({ error: "Draft entries must reference valid unique employees or loan accounts" }, { status: 400 });
  }
  if (employeeIds.length > 0 && !employerId) return NextResponse.json({ error: "Select an employer before saving employee entries" }, { status: 400 });

  try {
    const draftDatabase = kind === "LOAN" ? getSssLoanReportsPrisma() : getSssContributionsPrisma();
    if (draftId !== null) {
      const currentDatabase = await findSssDraftDatabase(draftId);
      if (!currentDatabase) return NextResponse.json({ error: "SSS report draft not found" }, { status: 404 });
      if (currentDatabase !== draftDatabase) {
        return NextResponse.json({ error: "An SSS report draft cannot be changed to a different report type" }, { status: 409 });
      }
    }
    // One draft per employer + type + period + PRN. Without this, autosave kept minting
    // a new draft for the same report every time the editor was reopened.
    if (employerId !== null && prn) {
      const identity = { kind, employerId, applicableMonth: month, applicableYear: year, prn };
      const siblingDrafts = await draftDatabase.sssReportDraft.findMany({
        where: { kind, employerId, applicableMonth: month, applicableYear: year },
        select: { id: true, kind: true, employerId: true, applicableMonth: true, applicableYear: true, prn: true },
      });
      if (siblingDrafts.some((sibling) => isSameSssDraft(identity, sibling, draftId))) {
        return NextResponse.json({ error: describeDuplicateSssDraft(identity, monthNames[month - 1]) }, { status: 409 });
      }
    }
    const [employees, loans, loanListLoans] = await Promise.all([
      employeeIds.length
        ? prisma.employee.findMany({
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
      })
        : Promise.resolve([]),
      hasAccountRows
        ? getSssLoansPrisma().sssLoan.findMany({
          where: { id: { in: sssLoanIds } },
          select: { id: true, employeeId: true, loanAccountNumber: true },
        })
        : Promise.resolve([]),
      hasAccountRows
        ? getSssLoansPrisma().loan.findMany({
          where: { id: { in: loanListIds }, provider: "SSS" },
          select: { id: true, provider: true, employeeId: true, loanAccountNumber: true },
        })
        : Promise.resolve([]),
    ]);
    if (employees.length !== uniqueEmployeeIds.length) return NextResponse.json({ error: "Each draft employee must still exist" }, { status: 400 });
    if (hasAccountRows && (loans.length !== sssLoanIds.length || loanListLoans.length !== loanListIds.length)) {
      return NextResponse.json({ error: "Each draft loan account must still exist" }, { status: 400 });
    }
    const employeeById = new Map(employees.map((employee) => [employee.id, employee]));
    const sssLoanById = new Map(loans.map((loan) => [loan.id, loan]));
    const loanListById = new Map(loanListLoans.map((loan) => [loan.id, loan]));
    const seenAccountNumbers = new Set<string>();
    const normalizedEntries = parsedEntries.map((entry, index) => {
      const employee = employeeById.get(employeeIds[index])!;
      const selectedMsc = Number(entry.monthlySalaryCredit);
      const monthlySalaryCredit = kind === "CONTRIBUTION" && Number.isFinite(selectedMsc) && getSssContributionBracketForYear(year, selectedMsc)
        ? selectedMsc
        : null;
      const loanAmount = typeof entry.loanAmount === "string" && /^[\d.]{0,32}$/.test(entry.loanAmount) ? entry.loanAmount : "";
      const reference = loanReferences[index];
      let sssLoanId: number | null = null;
      let loanId: string | null = null;
      let loanAccountNumber: string | null = null;
      if (reference?.source === "SSS_LOAN") {
        const loan = sssLoanById.get(reference.id);
        if (!isLoanAccountLinkedToReportEmployee(loan, employee.id)) {
          throw new Error("Draft loan account must belong to the selected employee");
        }
        sssLoanId = loan.id;
        loanAccountNumber = loan.loanAccountNumber;
      } else if (reference?.source === "LOAN_LIST") {
        const loan = loanListById.get(reference.id);
        if (!isSssLoanListAccountLinkedToReportEmployee(loan, employee.id)) {
          throw new Error("Draft loan account must belong to the selected employee and use the SSS provider");
        }
        loanId = loan.id;
        loanAccountNumber = loan.loanAccountNumber;
      }
      if (loanAccountNumber) {
        const accountNumberKey = normalizeSssLoanAccountNumber(loanAccountNumber);
        if (!accountNumberKey || seenAccountNumbers.has(accountNumberKey)) {
          throw new Error("Draft loan account numbers must be unique");
        }
        seenAccountNumbers.add(accountNumberKey);
      }
      return {
        employeeId: employee.id,
        employeeCode: employee.employeeCode,
        employeeName: employeeName(employee),
        employeeSssNumber: employee.sssNumber,
        employeeEmployerId: employee.employerId,
        employeeEmployerName: employee.employer?.name ?? null,
        sssLoanId,
        loanId,
        loanAccountNumber: loanAccountNumber ?? (typeof entry.loanAccountNumber === "string" ? entry.loanAccountNumber : null),
        monthlySalaryCredit,
        loanAmount: kind === "LOAN" ? loanAmount : "",
      };
    });
    const data = {
      kind,
      employerId,
      prn,
      applicableMonth: month,
      applicableYear: year,
      amountDue,
      entries: normalizedEntries as Prisma.InputJsonArray,
    };
    const continuation = release
      ? { continuedBy: null, continuedAt: null }
      : { continuedBy: userId, continuedAt: new Date() };
    const draft = draftId === null
      ? await draftDatabase.sssReportDraft.create({
        data: { id: await nextSssReportDraftId(), ...data, ...continuation, createdBy: userId },
      })
      : await draftDatabase.sssReportDraft.updateMany({
        where: { id: draftId, continuedBy: userId },
        data: { ...data, ...continuation },
      }).then(async (result) => {
        if (result.count === 0) return null;
        return draftDatabase.sssReportDraft.findUnique({ where: { id: draftId } });
      });
    if (!draft) return NextResponse.json({ error: "SSS report draft not found" }, { status: 404 });
    return NextResponse.json({ draft }, { status: draftId === null ? 201 : 200, headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    if (error instanceof Error && error.message.includes("Draft loan account")) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error("Save SSS report draft error:", error);
    return NextResponse.json({ error: "Unable to save SSS report draft" }, { status: 500 });
  }
}

import {
  getEmployeesLookup,
  getLegacySssLoansForEmployeeList,
  getLoanEmployers,
  getLoans,
} from "@/app/actions/loans";
import { requireAdminSession } from "@/app/loans/loadLoansData";
import SssLoansListClient from "@/components/payments/sss/loans/SssLoansListClient";
import { mergeSssLoanSources } from "@/lib/sssLegacyLoanList";
import {
  DEFAULT_SSS_LOAN_LIST_RETURN_CONTEXT,
  getSssLoanListReturnContext,
} from "@/lib/sssLoanEmployeeWorkflow";
import { getPhilippineCalendarMonthIndex } from "@/lib/sssLoanBalance";

export const dynamic = "force-dynamic";

function parseMonthFilter(value: string | string[] | undefined) {
  if (value === "all") return "ALL";
  if (typeof value !== "string" || !/^(?:[1-9]|1[0-2])$/.test(value)) return null;
  return Number(value);
}

function parseYearFilter(value: string | string[] | undefined) {
  if (value === "all") return "ALL";
  if (typeof value !== "string" || !/^\d{4}$/.test(value) || Number(value) < 1900) return null;
  return Number(value);
}

function parseStatusFilter(value: string | string[] | undefined) {
  if (typeof value !== "string") return null;
  const normalized = value.toUpperCase();
  return normalized === "ACTIVE" || normalized === "INACTIVE" || normalized === "ALL"
    ? normalized
    : null;
}

export default async function SssLoansListPage({
  searchParams,
}: {
  searchParams: Promise<{
    addEmployeeId?: string | string[];
    employerId?: string | string[];
    kind?: string | string[];
    startMonth?: string | string[];
    startYear?: string | string[];
    status?: string | string[];
  }>;
}) {
  await requireAdminSession();
  const [allLoans, legacySssLoans, employees, employers] = await Promise.all([
    getLoans(),
    getLegacySssLoansForEmployeeList(),
    getEmployeesLookup(),
    getLoanEmployers(),
  ]);
  const params = await searchParams;
  const currentMonthIndex = getPhilippineCalendarMonthIndex(new Date());
  const initialMonthFilter = parseMonthFilter(params.startMonth);
  const initialYearFilter = parseYearFilter(params.startYear);
  const initialStatusFilter = parseStatusFilter(params.status);
  const requestedEmployeeId = params.addEmployeeId;
  const returnContext = getSssLoanListReturnContext(params.employerId, params.kind)
    ?? DEFAULT_SSS_LOAN_LIST_RETURN_CONTEXT;
  const parsedEmployeeId = typeof requestedEmployeeId === "string" && /^\d+$/.test(requestedEmployeeId)
    ? Number(requestedEmployeeId)
    : null;
  const activeEmployee = parsedEmployeeId !== null && employees.some((employee) => employee.id === parsedEmployeeId);
  const employeeSetup = requestedEmployeeId === undefined
    ? null
    : activeEmployee && parsedEmployeeId !== null
      ? { kind: "ready" as const, employeeId: parsedEmployeeId }
      : { kind: "unavailable" as const };

  return (
    <SssLoansListClient
      loans={mergeSssLoanSources(
        allLoans.filter((loan) => loan.provider === "SSS"),
        legacySssLoans,
      )}
      employees={employees}
      employers={employers}
      employeeSetup={employeeSetup}
      returnContext={returnContext}
      currentMonthIndex={currentMonthIndex}
      initialMonthFilter={initialMonthFilter ?? currentMonthIndex % 12 + 1}
      initialYearFilter={initialYearFilter ?? Math.floor(currentMonthIndex / 12)}
      initialStatusFilter={initialStatusFilter ?? "ACTIVE"}
    />
  );
}

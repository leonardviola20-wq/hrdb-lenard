import type { LoanRow } from "@/app/actions/loans";
import { normalizeSssLoanAccountNumber } from "@/lib/sssReportLoanEntry";
import { toSssLoanTypeCode } from "@/lib/sssLoanTypes";
import type { SssLoanType } from "@/lib/sssLoanTypes";

const loanTypeNames: Record<SssLoanType, string> = {
  S: "Salary",
  C: "Calamity",
  R: "Emergency",
};

type LegacySssLoanListInput = {
  id: number;
  loanType: string;
  loanAccountNumber: string;
  loanDate: string | null;
  loanAmount: string | null;
  monthlyAmortization: string;
  status: string;
  statusReason: string | null;
  employee: {
    id: number;
    name: string;
    nameMiddleInitial: string;
    sssNumber: string | null;
    biometricNumber: string | null;
    employerId: number | null;
    employerName: string;
    employerSssNumber: string | null;
    employerAddress: string | null;
  };
};

export function mapLegacySssLoanToRow(loan: LegacySssLoanListInput): LoanRow {
  const loanTypeCode = toSssLoanTypeCode(loan.loanType);
  return {
    id: `legacy-sss-${loan.id}`,
    provider: "SSS",
    source: "LEGACY_SSS_LOAN",
    legacySssLoanId: loan.id,
    loanType: loanTypeCode ? loanTypeNames[loanTypeCode] : loan.loanType,
    loanAccountNumber: loan.loanAccountNumber,
    loanDate: loan.loanDate,
    terms: "",
    statusReason: loan.statusReason ?? "",
    totalAmount: loan.loanAmount ?? "",
    monthlyAmortization: loan.monthlyAmortization,
    outstandingBalance: "",
    status: loan.status === "ACTIVE" ? "ACTIVE" : "INACTIVE",
    employeeName: loan.employee.name,
    employeeNameMiddleInitial: loan.employee.nameMiddleInitial,
    employeeSssNumber: loan.employee.sssNumber,
    employeeBiometricNumber: loan.employee.biometricNumber,
    employeeId: loan.employee.id,
    employeeEmployerId: loan.employee.employerId,
    employerName: loan.employee.employerName,
    employerSssNumber: loan.employee.employerSssNumber,
    employerAddress: loan.employee.employerAddress,
  };
}

export function mergeSssLoanSources(
  loanListRows: readonly LoanRow[],
  legacyRows: readonly LoanRow[],
): LoanRow[] {
  const seenAccountNumbers = new Set<string>();
  return [...loanListRows, ...legacyRows].filter((loan) => {
    const accountNumber = normalizeSssLoanAccountNumber(loan.loanAccountNumber);
    if (!accountNumber || seenAccountNumbers.has(accountNumber)) return false;
    seenAccountNumbers.add(accountNumber);
    return true;
  });
}

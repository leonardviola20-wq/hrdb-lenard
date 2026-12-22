import type { LoanRow } from "@/app/actions/loans";
import { getLoanReportPerCutoffAmount, sumLoanReportMonthlyAmounts } from "@/lib/loanReportMonthly";
import { getSssLoanEndDateFromApi, getSssLoanStartDateFromApi } from "@/lib/sssLoanBalance";
import { loanStatusLabels, peso } from "@/components/payments/loans/shared/format";
import { formatLoanDateMdy } from "@/lib/sssReportHelpers";

type EmployerSection = {
  key: string;
  name: string;
  sssNumber: string | null;
  address: string | null;
  loans: LoanRow[];
};

const loanTypeAbbreviations: Record<string, string> = {
  salary: "S",
  emergency: "R",
  calamity: "C",
};

function getEmployerSections(loans: readonly LoanRow[]): EmployerSection[] {
  const sections = new Map<string, EmployerSection>();
  for (const loan of loans) {
    const name = loan.employerName.trim() || "Unassigned employer";
    const sssNumber = loan.employerSssNumber?.trim() || null;
    const address = loan.employerAddress?.trim() || null;
    const key = `${loan.employeeEmployerId ?? ""}\u0000${name}\u0000${sssNumber ?? ""}\u0000${address ?? ""}`;
    const section = sections.get(key);
    if (section) {
      section.loans.push(loan);
    } else {
      sections.set(key, { key, name, sssNumber, address, loans: [loan] });
    }
  }
  return Array.from(sections.values());
}

function getEmployeeCount(loans: readonly LoanRow[]) {
  return new Set(loans.flatMap((loan) => loan.employeeId === null ? [] : [loan.employeeId])).size;
}

function getTotals(loans: readonly LoanRow[]) {
  return {
    amountDue: sumLoanReportMonthlyAmounts(loans.map((loan) => loan.monthlyAmortization)),
  };
}

function formatDate(value: Date | null) {
  return formatLoanDateMdy(value?.toISOString() ?? null);
}

function formatLoanType(value: string) {
  return loanTypeAbbreviations[value.trim().toLocaleLowerCase("en")] ?? "—";
}

function EmployerLoanSection({
  section,
  applicableMonth,
}: {
  section: EmployerSection;
  applicableMonth: string;
}) {
  const totals = getTotals(section.loans);
  return (
    <section className="sss-employee-loans-print-employer-section">
      <header className="sss-employee-loans-print-employer-header">
        <h2>
          {section.name.toLocaleUpperCase("en")} - {section.sssNumber ?? "—"}
        </h2>
        <p>{section.address ?? "—"}</p>
        <p>
          Applicable Month:{" "}
          <strong className="sss-employee-loans-print-applicable-month">
            {applicableMonth.toLocaleUpperCase("en")}
          </strong>
        </p>
      </header>
      <table>
        <colgroup>
          <col /><col /><col /><col /><col /><col /><col /><col /><col />
        </colgroup>
        <thead>
          <tr>
            <th scope="col">Employees SSS Number</th>
            <th scope="col">Name</th>
            <th scope="col">Loan Type</th>
            <th scope="col">Start Date</th>
            <th scope="col">End Date</th>
            <th scope="col">Amount Due</th>
            <th scope="col">Per Cut-Off</th>
            <th scope="col" className="sss-employee-loans-print-status-column">Status</th>
            <th scope="col">Notes</th>
          </tr>
        </thead>
        <tbody>
          {section.loans.map((loan) => (
            <tr key={loan.id}>
              <td>{loan.employeeSssNumber?.trim() || "—"}</td>
              <td>{loan.employeeName || "—"}</td>
              <td>{formatLoanType(loan.loanType)}</td>
              <td>{formatDate(getSssLoanStartDateFromApi(loan.loanDate, loan.loanType))}</td>
              <td>{formatDate(getSssLoanEndDateFromApi(loan.loanDate, loan.loanType))}</td>
              <td>{peso(loan.monthlyAmortization)}</td>
              <td>{peso(getLoanReportPerCutoffAmount(loan.monthlyAmortization))}</td>
              <td className="sss-employee-loans-print-status-column">{loanStatusLabels[loan.status]}</td>
              <td />
            </tr>
          ))}
        </tbody>
      </table>
      <footer className="sss-employee-loans-print-totals">
        <span>Employee Number: {getEmployeeCount(section.loans)}</span>
        <span>Amount Due Total: {peso(totals.amountDue)}</span>
      </footer>
    </section>
  );
}

export default function SssLoansPrintPreview({
  loans,
  applicableMonth,
}: {
  loans: readonly LoanRow[];
  applicableMonth: string;
}) {
  const sections = getEmployerSections(loans);
  const totals = getTotals(loans);
  return (
    <section className="sss-employee-loans-print-report" aria-hidden="true" aria-label="SSS loan print preview">
      {sections.length === 0 ? (
        <p>No SSS loans match your selected filters.</p>
      ) : sections.map((section) => (
        <EmployerLoanSection key={section.key} section={section} applicableMonth={applicableMonth} />
      ))}
      {sections.length > 1 && (
        <footer className="sss-employee-loans-print-totals sss-employee-loans-print-grand-total">
          <span>Employee Number: {getEmployeeCount(loans)}</span>
          <span>Amount Due Total: {peso(totals.amountDue)}</span>
        </footer>
      )}
    </section>
  );
}

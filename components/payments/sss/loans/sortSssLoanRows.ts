import type { LoanRow } from "@/app/actions/loans";
import { getSssLoanStartDateFromApi, parseSssLoanDateFromApi } from "@/lib/sssLoanBalance";

export type SssLoanSortColumn = "employee" | "loanType" | "date";
export type SssLoanSortDirection = "asc" | "desc";

export function sortSssLoanRows(
  rows: readonly LoanRow[],
  column: SssLoanSortColumn,
  direction: SssLoanSortDirection,
  useStartOfPayment: boolean,
) {
  return [...rows].sort((left, right) => {
    let comparison = 0;
    if (column === "employee") {
      comparison = (left.employeeNameMiddleInitial || left.employeeName).localeCompare(
        right.employeeNameMiddleInitial || right.employeeName,
        "en",
        { sensitivity: "base" },
      );
    } else if (column === "loanType") {
      comparison = left.loanType.localeCompare(right.loanType, "en", { sensitivity: "base" });
    } else {
      const leftDate = useStartOfPayment
        ? getSssLoanStartDateFromApi(left.loanDate, left.loanType)
        : parseSssLoanDateFromApi(left.loanDate);
      const rightDate = useStartOfPayment
        ? getSssLoanStartDateFromApi(right.loanDate, right.loanType)
        : parseSssLoanDateFromApi(right.loanDate);
      if (!leftDate) return rightDate ? 1 : 0;
      if (!rightDate) return -1;
      comparison = leftDate.getTime() - rightDate.getTime();
    }

    return direction === "asc" ? comparison : -comparison;
  });
}

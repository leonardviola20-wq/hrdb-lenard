import { withQuery } from "./payments";

export const SSS_LOAN_LIST_PATH = "/payments/sss/loans/list";
export type SssLoanListReturnKind = "CONTRIBUTION" | "LOAN";
export type SssLoanListReturnContext = {
  employerId: string;
  kind: SssLoanListReturnKind;
};

export const DEFAULT_SSS_LOAN_LIST_RETURN_CONTEXT: SssLoanListReturnContext = {
  employerId: "2",
  kind: "LOAN",
};

export function getSssLoanListReturnContext(
  employerId: unknown,
  kind: unknown,
): SssLoanListReturnContext | null {
  if (typeof employerId !== "string" || !/^[1-9]\d*$/.test(employerId)) return null;
  if (kind !== "CONTRIBUTION" && kind !== "LOAN") return null;
  return { employerId, kind };
}

export function getSssLoanListHref(returnContext: SssLoanListReturnContext): string {
  return withQuery(SSS_LOAN_LIST_PATH, returnContext);
}

export function getSssLoanListEmployeeCreateHref(returnContext: SssLoanListReturnContext): string {
  return withQuery("/employees/new", {
    returnTo: "sssLoanList",
    employerId: returnContext.employerId,
    kind: returnContext.kind,
  });
}

export function isSssLoanListEmployeeCreateReturn(returnTo: string | string[] | undefined): boolean {
  return returnTo === "sssLoanList";
}

export function getSssLoanListAddEmployeeHref(
  employeeId: number,
  returnContext?: SssLoanListReturnContext,
): string | null {
  if (!Number.isSafeInteger(employeeId) || employeeId <= 0) return null;

  return withQuery(SSS_LOAN_LIST_PATH, {
    addEmployeeId: String(employeeId),
    employerId: returnContext?.employerId,
    kind: returnContext?.kind,
  });
}

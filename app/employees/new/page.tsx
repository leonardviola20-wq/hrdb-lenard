import EmployeeProfileEditorPage from "@/components/employee-profile-editor";
import {
  DEFAULT_SSS_LOAN_LIST_RETURN_CONTEXT,
  getSssLoanListReturnContext,
  isSssLoanListEmployeeCreateReturn,
} from "@/lib/sssLoanEmployeeWorkflow";

export default async function NewEmployeePage({
  searchParams,
}: {
  searchParams: Promise<{
    returnTo?: string | string[];
    employerId?: string | string[];
    kind?: string | string[];
  }>;
}) {
  const params = await searchParams;
  const returnToSssLoanList = isSssLoanListEmployeeCreateReturn(params.returnTo);
  const sssLoanListReturnContext = returnToSssLoanList
    ? getSssLoanListReturnContext(params.employerId, params.kind) ?? DEFAULT_SSS_LOAN_LIST_RETURN_CONTEXT
    : undefined;
  return (
    <EmployeeProfileEditorPage
      returnToSssLoanList={returnToSssLoanList}
      sssLoanListReturnContext={sssLoanListReturnContext}
    />
  );
}

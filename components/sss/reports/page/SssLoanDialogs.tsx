"use client";

import { LoanDeleteDialog, LoanFormModal, LoanListDialog, LoanReportDialog } from "@/components/sss/reports/dialogs/LoanDialogs";
import SssCurrentLoanReportPreview from "@/components/sss/loans/SssCurrentLoanReportPreview";
import { usePopoverMenu } from "@/components/sss/reports/hooks/usePopoverMenu";
import type { useSssLoanManagement } from "@/components/sss/reports/hooks/useSssLoanManagement";
import { filterActiveLoanReportLoans, filterLoanRecords } from "@/components/sss/reports/routines/loanFilters";
import { handleLoanMenuAction } from "@/components/sss/reports/routines/loanMenuAction";
import type { Employer, PaymentKind, SssLoan } from "@/components/sss/reports/shared/types";
import type { FormEvent } from "react";

/**
 * The SSS loan dialogs (list, report, view/edit/create, delete) with their
 * handlers. Shared by the SSS reports page and the Payments / SSS loan page so
 * the loan workflows exist in exactly one place.
 */
export function SssLoanDialogs({
  loans,
  employers,
  employerId,
  employerName,
  kind,
  currentMonth,
  currentYear,
  setNotice,
}: {
  loans: ReturnType<typeof useSssLoanManagement>;
  /** Employer options for the Add Loan form's employer select. */
  employers: Employer[];
  employerId: string;
  employerName: string;
  kind: PaymentKind;
  currentMonth: number;
  currentYear: number;
  setNotice: (value: string) => void;
}) {
  const loanMenu = usePopoverMenu();

  const filteredLoanRecords = filterLoanRecords(loans.loanRecords, {
    selectedEmployerId: employerId,
    loanListSearch: loans.loanListSearch,
    loanAccountFilter: loans.loanAccountFilter,
    loanListStatus: loans.loanListStatus,
  });

  const filteredActiveLoanReportLoans = filterActiveLoanReportLoans({
    activeLoanReport: loans.activeLoanReport,
    activeLoanReportFilter: loans.activeLoanReportFilter,
    applicableYear: currentYear,
    applicableMonth: currentMonth,
  });
  const selectedEmployer = employers.find((employer) => String(employer.id) === employerId);

  const onLoanMenuAction = (loan: SssLoan, action: "menu" | "view" | "update" | "delete") =>
    handleLoanMenuAction(loan, action, loanMenu.openId, loanMenu.setOpenId, loans);
  const onLoanSubmit = (event: FormEvent<HTMLFormElement>) => void loans.saveSssLoan(event, setNotice);
  const onLoanEditSubmit = (event: FormEvent<HTMLFormElement>) => void loans.saveLoanEdit(event, setNotice);
  const onLoanViewEditSubmit = (event: FormEvent<HTMLFormElement>) => void loans.saveLoanViewEdit(event, setNotice);
  const onLoanDeleteConfirm = () => void loans.deleteLoan(setNotice);

  return (
    <>
      {loans.previewLoans && <SssCurrentLoanReportPreview
        loans={loans.previewLoans}
        employerName={employerName}
        employerSssNumber={selectedEmployer?.sss}
        employerAddress={selectedEmployer?.longAddress || selectedEmployer?.shortAddress}
        month={currentMonth}
        year={currentYear}
        onClose={() => { loans.setPreviewLoans(null); }}
      />}
      {loans.activeLoanReport && <LoanReportDialog
        activeLoanReport={loans.activeLoanReport}
        filteredLoans={filteredActiveLoanReportLoans}
        activeLoanReportFilter={loans.activeLoanReportFilter}
        setActiveLoanReportFilter={loans.setActiveLoanReportFilter}
        currentMonth={currentMonth}
        currentYear={currentYear}
        onClose={() => { loans.setActiveLoanReport(null); loans.setLoansOpen(true); }}
      />}

      {loans.loansOpen && <LoanListDialog
        loans={filteredLoanRecords}
        loanListSearch={loans.loanListSearch}
        setLoanListSearch={loans.setLoanListSearch}
        loanAccountFilter={loans.loanAccountFilter}
        setLoanAccountFilter={loans.setLoanAccountFilter}
        loanListStatus={loans.loanListStatus}
        setLoanListStatus={loans.setLoanListStatus}
        loanListError={loans.loanListError}
        loadingLoans={loans.loadingLoans}
        canManageLoans={loans.canManageLoans}
        kind={kind}
        loadingActiveLoanReport={loans.loadingActiveLoanReport}
        loadingLoanEmployees={loans.loadingLoanEmployees}
        openActiveLoanReport={() => void loans.openActiveLoanReport(employerName)}
        openSssLoanForm={() => void loans.openSssLoanForm()}
        onLoanMenuAction={onLoanMenuAction}
        onClose={() => loans.setLoansOpen(false)}
        loanMenuOpenId={loanMenu.openId}
        loanMenuRef={loanMenu.ref}
        showCancel
      />}

      {loans.loanViewTarget && <LoanFormModal
        mode="view"
        employers={employers}
        loanForm={loans.loanForm}
        setLoanForm={loans.setLoanForm}
        loanEmployees={loans.loanEmployees}
        loadingLoanEmployees={loans.loadingLoanEmployees}
        loanFormError={loans.loanViewEditError}
        loanFormSaving={loans.loanViewEditSaving}
        loanEditStatus={loans.loanEditStatus}
        setLoanEditStatus={loans.setLoanEditStatus}
        onSubmit={onLoanViewEditSubmit}
        onClose={() => { if (!loans.loanViewEditSaving) { loans.setLoanViewTarget(null); loans.setLoanViewEditMode(false); } }}
        selectedLoanEmployee={loans.loanEmployees.find((employee) => String(employee.id) === loans.loanForm.employeeId) ?? null}
      />}

      {loans.loanEditTarget && <LoanFormModal
        mode="edit"
        employers={employers}
        loanForm={loans.loanForm}
        setLoanForm={loans.setLoanForm}
        loanEmployees={loans.loanEmployees}
        loadingLoanEmployees={loans.loadingLoanEmployees}
        loanFormError={loans.loanEditError}
        loanFormSaving={loans.loanEditSaving}
        loanEditStatus={loans.loanEditStatus}
        setLoanEditStatus={loans.setLoanEditStatus}
        onSubmit={onLoanEditSubmit}
        onClose={() => { if (!loans.loanEditSaving) { loans.setLoanEditTarget(null); loans.setLoansOpen(true); } }}
        selectedLoanEmployee={null}
      />}

      {loans.loanEntryOpen && <LoanFormModal
        mode="create"
        employers={employers}
        loanForm={loans.loanForm}
        setLoanForm={loans.setLoanForm}
        loanEmployees={loans.loanEmployees}
        loadingLoanEmployees={loans.loadingLoanEmployees}
        loanFormError={loans.loanFormError}
        loanFormSaving={loans.loanFormSaving}
        loanEditStatus={loans.loanEditStatus}
        setLoanEditStatus={loans.setLoanEditStatus}
        onSubmit={onLoanSubmit}
        onClose={() => { loans.setLoanEntryOpen(false); loans.setLoansOpen(true); }}
        selectedLoanEmployee={loans.loanEmployees.find((employee) => String(employee.id) === loans.loanForm.employeeId) ?? null}
      />}

      <LoanDeleteDialog
        target={loans.loanDeleteTarget}
        saving={loans.loanDeleteSaving}
        error={loans.loanListError}
        onCancel={() => { if (!loans.loanDeleteSaving) loans.setLoanDeleteTarget(null); }}
        onConfirm={onLoanDeleteConfirm}
      />
    </>
  );
}

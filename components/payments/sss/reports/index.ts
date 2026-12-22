// Shared primitives
export { inputClass, labelClass, formatMoney } from "@/components/payments/sss/reports/shared/constants";
export { dateOnly, monthNames, formatMoney as formatMoneyFmt } from "@/components/payments/sss/reports/shared/format";
export type {
  PaymentKind, DraftSaveStatus, Employee, Employer, SssLoan, ActiveLoanReport,
  DraftEntry, SssReportDraft, SavedEntry, Report, LoanFormState, LoanEditStatusState,
  PaymentFormState, DraftFormState,
} from "@/components/payments/sss/reports/shared/types";
export { Modal } from "@/components/payments/sss/reports/shared/Modal";
export { AmountDueInput, AmountPaidInput, Field, Info, MoneyInput, LoanDetail } from "@/components/payments/sss/reports/shared/SmallComponents";
export { CompensationRangePicker } from "@/components/payments/sss/reports/shared/CompensationRangePicker";
export { EmployeeEntryPicker } from "@/components/payments/sss/reports/shared/EmployeeEntryPicker";
export { useDismissableMenu } from "@/hooks/useDismissableMenu";

// Tables
export { DraftsMenu, EntriesTable, ReportPreview, ReportSavedView, ReportMetaLine, DeleteConfirmDialog } from "@/components/payments/sss/reports/tables/ReportsTables";
export { AnnualReportsTable } from "@/components/payments/sss/reports/tables/AnnualReportsTable";

// Dialogs
export { ReportDeleteDialog, PaymentDialog, ContributionTableDialog } from "@/components/payments/sss/reports/dialogs/ReportDialogs";
export { LoanReportDialog, LoanListDialog, LoanFormModal, LoanDeleteDialog } from "@/components/payments/sss/reports/dialogs/LoanDialogs";
export { CreateReportModal } from "@/components/payments/sss/reports/dialogs/CreateReportModal";
export { CreateReportDialogFooter } from "@/components/payments/sss/reports/dialogs/CreateReportDialogFooter";
export { ReportFields } from "@/components/payments/sss/reports/dialogs/ReportFields";
export { EmployeeEntriesSection } from "@/components/payments/sss/reports/dialogs/EmployeeEntriesSection";
export { ViewReportModal } from "@/components/payments/sss/reports/dialogs/ViewReportModal";

// Page-level pieces
export { ReportsPanelHeading } from "@/components/payments/sss/reports/page/ReportsPanelHeading";
export { ReportsToolbar } from "@/components/payments/sss/reports/page/ReportsToolbar";

// Hooks
export { useSssReportData, useSssDraftPersistence } from "@/components/payments/sss/reports/hooks/useSssReportData";
export { useSssLoanManagement } from "@/components/payments/sss/reports/hooks/useSssLoanManagement";
export { useSssReportForm } from "@/components/payments/sss/reports/hooks/useSssReportForm";
export { useReportDebouncedAutoSave } from "@/components/payments/sss/reports/hooks/useReportDebouncedAutoSave";
export { usePopoverMenu } from "@/components/payments/sss/reports/hooks/usePopoverMenu";

// Routines
export { filterLoanRecords, filterActiveLoanReportLoans } from "@/components/payments/sss/reports/routines/loanFilters";
export { handleLoanMenuAction } from "@/components/payments/sss/reports/routines/loanMenuAction";
export { deleteReport, resumeReportDraft, deleteReportDraft, saveReportRequest, savePaymentRequest } from "@/components/payments/sss/reports/routines/reportCrud";
export { draftHasContent, validateDraftFields } from "@/components/payments/sss/reports/routines/draftGuard";

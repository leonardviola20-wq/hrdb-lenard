import { Suspense } from "react";
import SssReportsPage from "@/components/payments/sss/reports/SssReportsPage";

/**
 * Loan entry: the standalone Generate Loan Report editor for the employer in `?employerId=`.
 * The padding matches `/payments/contributions/all` (`p-4 sm:p-6`) so the breadcrumb, header
 * and form share the same gutter as the Contribution entry page and both list tabs.
 */
export default function Page() {
  return (
    <Suspense fallback={<main className="payments-page min-h-[calc(100dvh-8.5rem)] p-4 sm:p-6" aria-busy="true" />}>
      <main className="payments-page min-h-[calc(100dvh-8.5rem)] w-full p-4 sm:p-6">
        <SssReportsPage directCreateMode loanCreateMode />
      </main>
    </Suspense>
  );
}

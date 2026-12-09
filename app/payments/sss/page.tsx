import { Suspense } from "react";
import SssPaymentsPage from "@/components/payments/sss/SssPaymentsPage";

export default function Page() {
  return (
    <Suspense fallback={<main className="payments-page min-h-[calc(100dvh-8.5rem)] p-4 sm:p-6" aria-busy="true" />}>
      <SssPaymentsPage />
    </Suspense>
  );
}

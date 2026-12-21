"use client";

import { useState } from "react";
import { EyeIcon } from "@heroicons/react/24/outline";
import type { LoanRow } from "@/app/actions/loans";
import SssCurrentLoanReportPreview from "@/components/sss/loans/SssCurrentLoanReportPreview";

function getCurrentPeriod() {
  const parts = new Intl.DateTimeFormat("en-US", {
    month: "numeric",
    timeZone: "Asia/Manila",
    year: "numeric",
  }).formatToParts(new Date());
  const month = parts.find((part) => part.type === "month");
  const year = parts.find((part) => part.type === "year");

  if (!month || !year) {
    throw new Error("Unable to determine the current SSS report period.");
  }

  return { month: Number(month.value), year: Number(year.value) };
}

export default function SssCurrentLoanPreviewAction({ loans }: { loans: LoanRow[] }) {
  const [period] = useState(getCurrentPeriod);
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        title="Open previous live-loan preview"
        onClick={() => setIsOpen(true)}
        className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg border border-blue-300 bg-white px-4 text-sm font-semibold text-blue-800 shadow-sm transition hover:bg-blue-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
      >
        <EyeIcon aria-hidden="true" className="h-4 w-4" />
        Previous Preview
      </button>
      {isOpen && (
        <SssCurrentLoanReportPreview
          loans={loans}
          employerName="All Employers"
          month={period.month}
          year={period.year}
          onClose={() => setIsOpen(false)}
        />
      )}
    </>
  );
}

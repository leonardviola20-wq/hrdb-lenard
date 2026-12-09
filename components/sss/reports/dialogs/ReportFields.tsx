"use client";

import { AmountDueInput, Field } from "../shared/SmallComponents";
import { inputClass } from "../shared/constants";
import { monthNames } from "../shared/format";
import type { Dispatch, SetStateAction } from "react";
import type { DraftFormState, Employer, PaymentKind, Report } from "../shared/types";

/** Subcomponent: employer / PRN / period / amount fields of the create-report form. */
export function ReportFields(props: {
  kind: PaymentKind;
  editReport: Report | null;
  employers: Employer[];
  draft: DraftFormState;
  setDraft: Dispatch<SetStateAction<DraftFormState>>;
  existingLoanReportMonths: Set<number>;
  existingContributionReportMonths: Set<number>;
  currentYear: number;
  /** Locked employer identity: when set the Employer selector is replaced by name/address/SSS number. */
  employer?: Employer | null;
  clearError: () => void;
  clearEntries: () => void;
}) {
  const update = (patch: Partial<DraftFormState>) => props.setDraft((current) => ({ ...current, ...patch }));
  return (
    <div className="space-y-4">
      {props.employer ? (
        // The employer is already chosen on `/payments`; the report must not switch it.
        <div className="space-y-0.5 border-b border-slate-200 pb-3 text-sm">
          <input type="hidden" name="employerId" value={props.draft.employerId} />
          <p className="font-semibold text-slate-900">{props.employer.name}</p>
          <p className="text-xs text-slate-700">{props.employer.longAddress || props.employer.shortAddress || "—"}</p>
          <p className="font-mono text-xs text-slate-700">{props.employer.sss || "—"}</p>
        </div>
      ) : (
        <Field label="Employer" required>
          <select required value={props.draft.employerId} onChange={(event) => { update({ employerId: event.target.value }); props.clearError(); if (!props.editReport) props.clearEntries(); }} className={inputClass}>
            <option value="">Select employer</option>
            {props.employers.map((employer) => <option key={employer.id} value={String(employer.id)}>{employer.name}</option>)}
          </select>
        </Field>
      )}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Field label="PRN (Payment Reference Number)" required>
          <input required value={props.draft.prn} onChange={(event) => update({ prn: event.target.value })} className={inputClass} placeholder="Enter PRN" />
        </Field>
        <Field label="Applicable Month" required>
          <select
            required={props.kind === "CONTRIBUTION"}
            value={props.draft.month}
            onChange={(event) => { update({ month: event.target.value }); props.clearError(); }}
            className={inputClass}
          >
            {props.kind === "CONTRIBUTION" && <option value="">Select an available month</option>}
            {monthNames.map((month, index) => {
              const monthNumber = index + 1;
              const unavailable = !props.editReport && (props.kind === "LOAN"
                ? props.existingLoanReportMonths.has(monthNumber)
                : props.existingContributionReportMonths.has(monthNumber));
              const unavailableLabel = props.kind === "LOAN" ? " (Paid)" : " (Report exists)";
              return <option key={month} value={String(monthNumber)} disabled={unavailable}>{month}{unavailable ? unavailableLabel : ""}</option>;
            })}
          </select>
          {props.kind === "LOAN" && !props.editReport && <p className="mt-1 text-xs text-slate-500">Months marked “Paid” are unavailable for this employer and year.</p>}
          {props.kind === "CONTRIBUTION" && !props.editReport && props.existingContributionReportMonths.size === 12
            ? <p role="status" className="mt-1 text-xs text-amber-700">No months are available for this employer and year. Choose another year or edit an existing report.</p>
            : props.kind === "CONTRIBUTION" && !props.editReport && <p className="mt-1 text-xs text-slate-500">Months marked “Report exists” are unavailable for this employer and year.</p>}
        </Field>
        <Field label="Applicable Year" required>
          <select value={props.draft.year} onChange={(event) => { update({ year: event.target.value }); props.clearError(); }} className={inputClass}>
            {Array.from({ length: Math.max(1, props.currentYear - 2023 + 2) }, (_, index) => String(props.currentYear + 1 - index))
              .filter((year) => Number(year) >= 2023)
              .map((year) => <option key={year} value={year}>{year}</option>)}
          </select>
        </Field>
        <Field label="Amount Due" required>
          <AmountDueInput value={props.draft.amountDue} onChange={(value) => update({ amountDue: value })} />
        </Field>
      </div>
    </div>
  );
}

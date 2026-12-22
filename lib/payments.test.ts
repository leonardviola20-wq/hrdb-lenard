import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  PAYMENTS_AGENCIES,
  isPaymentsAgency,
  legacyReportsRedirectTarget,
  paymentsAgencyHref,
  paymentsEmployersHref,
  pagibigPaymentsHref,
  philhealthPaymentsHref,
  sssContributionNewHref,
  sssLoanReportReturnHref,
  sssPaymentsListHref,
  sssPaymentsNewReportHref,
  withQuery,
} from "./payments";

describe("payments module helpers", () => {
  it("lists the government agencies in display order", () => {
    assert.deepEqual(PAYMENTS_AGENCIES.map((agency) => agency.label), ["SSS", "Pag-IBIG", "PhilHealth"]);
  });

  it("recognises only known agencies", () => {
    assert.equal(isPaymentsAgency("sss"), true);
    assert.equal(isPaymentsAgency("pagibig"), true);
    assert.equal(isPaymentsAgency("philhealth"), true);
    assert.equal(isPaymentsAgency("reports"), false);
    assert.equal(isPaymentsAgency(null), false);
  });

  it("builds agency and SSS list links", () => {
    assert.equal(paymentsAgencyHref("sss"), "/payments/sss");
    assert.equal(sssPaymentsListHref("12", "CONTRIBUTION"), "/payments/sss?employerId=12&kind=CONTRIBUTION");
    assert.equal(sssPaymentsListHref("12", "LOAN"), "/payments/sss?employerId=12&kind=LOAN");
    assert.equal(
      sssContributionNewHref("12"),
      "/payments/sss/new?employerId=12&provider=sss",
    );
  });

  it("routes the SSS Payments New action to the selected report kind", () => {
    assert.equal(
      sssPaymentsNewReportHref("12", "CONTRIBUTION"),
      "/payments/sss/new?employerId=12&provider=sss&from=sss-payments",
    );
    assert.equal(
      sssPaymentsNewReportHref("12", "LOAN"),
      "/payments/sss/loans/new?employerId=12&kind=LOAN&from=sss-payments",
    );
  });

  it("appends a saved-draft id to the same editor route", () => {
    assert.equal(
      sssPaymentsNewReportHref("12", "LOAN", { draftId: "7" }),
      "/payments/sss/loans/new?employerId=12&kind=LOAN&from=sss-payments&draftId=7",
    );
    assert.equal(
      sssPaymentsNewReportHref("12", "CONTRIBUTION", { draftId: "7" }),
      "/payments/sss/new?employerId=12&provider=sss&from=sss-payments&draftId=7",
    );
  });

  it("returns standalone Loan reports to their originating employer context", () => {
    assert.equal(sssLoanReportReturnHref("12", "sss-payments"), "/payments/sss?employerId=12&kind=LOAN");
    assert.equal(sssLoanReportReturnHref("12", null), "/payments?employerId=12");
  });

  it("builds Pag-IBIG and PhilHealth employer-view links", () => {
    assert.equal(pagibigPaymentsHref("12"), "/payments/pagibig?employerId=12&view=payments");
    assert.equal(pagibigPaymentsHref("12", "members"), "/payments/pagibig?employerId=12&view=members");
    assert.equal(philhealthPaymentsHref("12"), "/payments/philhealth?employerId=12&view=reports");
    assert.equal(philhealthPaymentsHref("12", "employees"), "/payments/philhealth?employerId=12&view=employees");
    assert.equal(pagibigPaymentsHref(""), "/payments/pagibig?view=payments");
  });

  it("builds the Payments employer page link", () => {
    assert.equal(paymentsEmployersHref("12"), "/payments?employerId=12");
  });

  it("drops empty query values", () => {
    assert.equal(withQuery("/payments/sss", { employerId: "", kind: null, view: undefined }), "/payments/sss");
    assert.equal(withQuery("/payments/sss", { employerId: "4" }), "/payments/sss?employerId=4");
  });

  it("redirects every legacy reports URL to the payments module", () => {
    assert.equal(legacyReportsRedirectTarget("/reports", ""), "/payments");
    assert.equal(legacyReportsRedirectTarget("/reports/sss", "?employerId=7&kind=LOAN"), "/payments/sss?employerId=7&kind=LOAN");
    assert.equal(legacyReportsRedirectTarget("/reports/pagibig", "?employerId=3&view=payments"), "/payments/pagibig?employerId=3&view=payments");
    assert.equal(legacyReportsRedirectTarget("/reports/philhealth", "?employerId=2"), "/payments/philhealth?employerId=2");
    assert.equal(
      legacyReportsRedirectTarget("/reports/contributions/all", "?provider=sss&employerId=9"),
      "/payments/contributions/all?provider=sss&employerId=9",
    );
    assert.equal(
      legacyReportsRedirectTarget("/reports/pagibig/payments", "?employerId=3"),
      "/payments/pagibig?employerId=3&view=payments",
    );
  });

  it("sends the old Loan sub-link to the SSS page with the Loan kind", () => {
    assert.equal(
      legacyReportsRedirectTarget("/reports/contributions", "?kind=LOAN"),
      "/payments/sss?kind=LOAN",
    );
  });

  it("ignores paths outside the reports module", () => {
    assert.equal(legacyReportsRedirectTarget("/payments", "?employerId=1"), null);
    assert.equal(legacyReportsRedirectTarget("/employees", ""), null);
  });
});

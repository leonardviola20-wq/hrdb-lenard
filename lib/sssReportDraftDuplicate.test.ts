import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { describeDuplicateSssDraft, isSameSssDraft, normalizeDraftPrn } from "./sssReportDraftDuplicate";

const base = { kind: "LOAN", employerId: 2, applicableMonth: 12, applicableYear: 2026, prn: "PRN-1" };

describe("isSameSssDraft", () => {
  it("matches the same employer, kind, period and PRN", () => {
    assert.equal(isSameSssDraft(base, { ...base, id: 9 }), true);
  });

  it("ignores PRN case and surrounding whitespace", () => {
    assert.equal(isSameSssDraft({ ...base, prn: " prn-1 " }, { ...base, prn: "PRN-1" }), true);
    assert.equal(normalizeDraftPrn("  ab-12 "), "AB-12");
  });

  it("treats a different PRN as a different draft", () => {
    assert.equal(isSameSssDraft(base, { ...base, prn: "PRN-2" }), false);
  });

  it("treats a different month, year, kind or employer as a different draft", () => {
    assert.equal(isSameSssDraft(base, { ...base, applicableMonth: 11 }), false);
    assert.equal(isSameSssDraft(base, { ...base, applicableYear: 2025 }), false);
    assert.equal(isSameSssDraft(base, { ...base, kind: "CONTRIBUTION" }), false);
    assert.equal(isSameSssDraft(base, { ...base, employerId: 3 }), false);
  });

  it("never matches drafts without an employer", () => {
    assert.equal(isSameSssDraft({ ...base, employerId: null }, base), false);
    assert.equal(isSameSssDraft(base, { ...base, employerId: null }), false);
  });

  it("does not match the draft being edited", () => {
    assert.equal(isSameSssDraft(base, { ...base, id: 9 }, 9), false);
    assert.equal(isSameSssDraft(base, { ...base, id: 9 }, 10), true);
  });
});

describe("describeDuplicateSssDraft", () => {
  it("names the period and PRN in the message", () => {
    const message = describeDuplicateSssDraft(base, "December");
    assert.match(message, /loan draft already exists/);
    assert.match(message, /December 2026/);
    assert.match(message, /PRN-1/);
  });

  it("says contribution for contribution drafts", () => {
    assert.match(describeDuplicateSssDraft({ ...base, kind: "CONTRIBUTION" }, "December"), /contribution draft/);
  });
});

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildEmployerRecord,
  buildEmployerRoster,
  employerAddress,
  employerProviderNumber,
  employerSssNumber,
  parseEmployerId,
} from "@/components/payments/employer/employerProfile";

describe("payments employer profile helpers", () => {
  it("normalises the employer summary projection", () => {
    const employer = buildEmployerRecord({
      id: 3,
      name: " Example Employer ",
      company: "Trade Name",
      status: "Active",
      logo: null,
      branches: "Arya 1",
      shortAddress: "Short",
      longAddress: "Long address",
      sss: "02-1234567-1",
      hdmf: "1234-5678-9012",
      phic: "12-345678901-2",
      _count: { employees: 41 },
    });
    assert.equal(employer.name, "Example Employer");
    assert.equal(employer.employeeCount, 41);
    assert.equal(employerAddress(employer), "Long address");
    assert.equal(employerSssNumber(employer), "02-1234567-1");
    assert.equal(employerProviderNumber(employer, "pagibig"), "1234-5678-9012");
    assert.equal(employerProviderNumber(employer, "philhealth"), "12-345678901-2");
  });

  it("falls back to the short address and blank values read as missing", () => {
    const employer = buildEmployerRecord({ id: 1, name: "One", shortAddress: "Short", longAddress: "", sss: "  ", _count: {} });
    assert.equal(employerAddress(employer), "Short");
    assert.equal(employerSssNumber(employer), null);
    assert.equal(employer.employeeCount, 0);
    assert.equal(employerAddress(null), null);
  });

  it("rejects malformed employer payloads", () => {
    assert.throws(() => buildEmployerRecord(null));
    assert.throws(() => buildEmployerRecord({ id: 0, name: "x" }));
    assert.throws(() => buildEmployerRecord({ id: 2, name: " " }));
    assert.throws(() => buildEmployerRoster("no"));
    assert.deepEqual(buildEmployerRoster([{ id: 2, name: "Two" }]), [{ id: 2, name: "Two" }]);
  });

  it("validates the employer query value", () => {
    assert.equal(parseEmployerId("12"), "12");
    assert.equal(parseEmployerId("0"), "");
    assert.equal(parseEmployerId("-4"), "");
    assert.equal(parseEmployerId("abc"), "");
    assert.equal(parseEmployerId(null), "");
  });
});

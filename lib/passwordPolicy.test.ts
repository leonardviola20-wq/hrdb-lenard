import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isBreachedPassword, passwordByteLength, validatePassword } from "./passwordPolicy";

describe("password policy", () => {
  it("accepts a password with an uppercase letter, a number, and a special character", () => {
    assert.deepEqual(validatePassword("Str0ng!Pass"), { ok: true });
  });

  it("reports the first failing rule", () => {
    assert.deepEqual(validatePassword("Ab1!"), { ok: false, reason: "length" });
    assert.deepEqual(validatePassword("lowercase1!"), { ok: false, reason: "uppercase" });
    assert.deepEqual(validatePassword("NoNumbers!"), { ok: false, reason: "number" });
    assert.deepEqual(validatePassword("NoSpecial1"), { ok: false, reason: "special" });
    assert.deepEqual(validatePassword("Abcdefgh1!"), { ok: true });
    // Non-ASCII letters satisfy the letter classes but not the uppercase rule.
    assert.deepEqual(validatePassword("Ábcdefg1!"), { ok: false, reason: "uppercase" });
  });

  it("rejects values over 72 bytes (measured in UTF-8, not characters)", () => {
    assert.equal(passwordByteLength("é"), 2);
    assert.deepEqual(validatePassword(`${"á".repeat(40)}A1!`), { ok: false, reason: "bytes" });
  });

  it("rejects non-string input", () => {
    assert.deepEqual(validatePassword(undefined), { ok: false, reason: "length" });
    assert.deepEqual(validatePassword(12345678), { ok: false, reason: "length" });
  });
});

describe("breached password detection", () => {
  it("flags the most common leaked passwords", () => {
    assert.equal(isBreachedPassword("password"), true);
    assert.equal(isBreachedPassword("Password123"), true);
    assert.equal(isBreachedPassword("admin123"), true);
    assert.equal(isBreachedPassword("qwerty"), true);
    assert.equal(isBreachedPassword("123456"), true);
    assert.equal(isBreachedPassword("123456789"), true);
  });

  it("ignores case and trailing digits or symbols", () => {
    assert.equal(isBreachedPassword("PaSsWoRd2024!"), true);
    assert.equal(isBreachedPassword("letmein!!"), true);
  });

  it("recognizes common letter substitutions", () => {
    assert.equal(isBreachedPassword("p@ssw0rd"), true);
    assert.equal(isBreachedPassword("Pa$$word"), true);
  });

  it("does not flag unique passwords or empty input", () => {
    assert.equal(isBreachedPassword("Tr0ub4dor&3-harbor-budget"), false);
    assert.equal(isBreachedPassword(""), false);
    assert.equal(isBreachedPassword(undefined), false);
  });
});

import assert from "node:assert/strict";
import { test } from "node:test";
import {
  calculateAge,
  csvDate,
  displayDate,
  displayJoinedDate,
  displayMobile,
  employeeFileHref,
  formatDigits,
  formatLabel,
  formatMobile,
} from "./employeeDirectoryFormat";

test("formatDigits groups by the given sizes", () => {
  assert.equal(formatDigits("123456789012", [3, 3, 3]), "123-456-789");
  assert.equal(formatDigits("1234", [3, 3, 3]), "123-4");
  assert.equal(formatDigits("", [3, 3]), "");
});

test("formatDigits strips non-digits and truncates to the group total", () => {
  assert.equal(formatDigits("12-34 56abc78", [3, 3, 3]), "123-456-78");
  assert.equal(formatDigits("12345678901234", [3, 3, 3]), "123-456-789");
});

test("formatMobile renders the 11-digit Philippine format", () => {
  assert.equal(formatMobile("09123456789"), "0912 345 6789");
  assert.equal(formatMobile("+63 912 345 6789"), "6391 234 5678");
  assert.equal(formatMobile("0912"), "0912");
  assert.equal(formatMobile(""), "");
});

test("displayMobile falls back for empty values", () => {
  assert.equal(displayMobile(null), "Not set");
  assert.equal(displayMobile(""), "Not set");
  assert.equal(displayMobile("09123456789"), "0912 345 6789");
});

test("formatLabel splits camelCase and capitalises", () => {
  assert.equal(formatLabel("dateStarted"), "Date Started");
  assert.equal(formatLabel("sssNumber"), "Sss Number");
  assert.equal(formatLabel("name"), "Name");
});

test("calculateAge returns full years and handles missing input", () => {
  assert.equal(calculateAge(null), null);
  assert.equal(calculateAge(""), null);
  assert.equal(calculateAge("not-a-date"), null);
  assert.equal(calculateAge("1990-06-15", new Date(2024, 5, 15)), 34); // birthday today
  assert.equal(calculateAge("1990-06-15", new Date(2024, 5, 14)), 33); // day before
  assert.equal(calculateAge("1990-06-15", new Date(2024, 5, 16)), 34); // day after
});

test("calculateAge never returns a negative value", () => {
  assert.equal(calculateAge("2030-01-01", new Date(2024, 0, 1)), 0);
});

test("displayDate returns Not set for empty values", () => {
  assert.equal(displayDate(null), "Not set");
  assert.equal(displayDate(""), "Not set");
  assert.equal(displayDate("2024-01-05"), new Date("2024-01-05").toLocaleDateString());
});

test("displayJoinedDate formats as Mon DD, YYYY", () => {
  assert.equal(displayJoinedDate("2024-01-05"), "Jan 05, 2024");
  assert.equal(displayJoinedDate(null), "Not set");
  assert.equal(displayJoinedDate("nope"), "Not set");
});

test("csvDate slices to the date portion", () => {
  assert.equal(csvDate("2024-01-05T10:30:00.000Z"), "2024-01-05");
  assert.equal(csvDate(null), "");
});

test("employeeFileHref builds the 201 File route", () => {
  assert.equal(employeeFileHref(42), "/employees/42");
});

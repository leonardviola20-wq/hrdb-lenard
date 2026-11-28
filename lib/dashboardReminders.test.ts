import assert from "node:assert/strict";
import { test } from "node:test";
import {
  birthdayCountLabel,
  birthdayCountdown,
  firstNameOnly,
  formatBirthDate,
  nameInitials,
} from "./dashboardReminders";

test("firstNameOnly takes the first word", () => {
  assert.equal(firstNameOnly("Maria Clara"), "Maria");
  assert.equal(firstNameOnly("  Jose  "), "Jose");
  assert.equal(firstNameOnly("Sitti"), "Sitti");
});

test("firstNameOnly falls back to the original when blank", () => {
  assert.equal(firstNameOnly(""), "");
  assert.equal(firstNameOnly("   "), "   ");
});

test("nameInitials combines one letter from each name", () => {
  assert.equal(nameInitials("Maria", "Santos"), "MS");
  assert.equal(nameInitials("jose", "rizal"), "JR");
  assert.equal(nameInitials("  Ana", "  Cruz"), "AC");
});

test("nameInitials tolerates missing names", () => {
  assert.equal(nameInitials("", "Cruz"), "C");
  assert.equal(nameInitials("Ana", ""), "A");
  assert.equal(nameInitials("", ""), "");
});

test("birthdayCountdown says Today on the day", () => {
  assert.equal(birthdayCountdown(0), "Today");
});

test("birthdayCountdown uses days below a week", () => {
  assert.equal(birthdayCountdown(1), "In 1d");
  assert.equal(birthdayCountdown(6), "In 6d");
});

test("birthdayCountdown switches to rounded-up weeks at seven days", () => {
  assert.equal(birthdayCountdown(7), "In 1w");
  assert.equal(birthdayCountdown(8), "In 2w");
  assert.equal(birthdayCountdown(14), "In 2w");
  assert.equal(birthdayCountdown(21), "In 3w");
});

test("formatBirthDate renders a short UTC date", () => {
  assert.equal(formatBirthDate("1990-01-05T00:00:00.000Z"), "Jan 05");
  assert.equal(formatBirthDate("2024-12-31T00:00:00.000Z"), "Dec 31");
});

test("birthdayCountLabel pluralises correctly", () => {
  assert.equal(birthdayCountLabel(1), "1 upcoming birthday");
  assert.equal(birthdayCountLabel(0), "0 upcoming birthdays");
  assert.equal(birthdayCountLabel(4), "4 upcoming birthdays");
});

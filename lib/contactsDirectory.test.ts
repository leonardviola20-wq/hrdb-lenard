import assert from "node:assert/strict";
import { test } from "node:test";
import {
  contactInitials,
  filterContacts,
  parsePhones,
  secondaryCategories,
  serializePhones,
  type DirectoryContact,
} from "./contactsDirectory";

const contact = (over: Partial<DirectoryContact> & { id: number }): DirectoryContact => {
  const base: DirectoryContact = {
    id: over.id,
    companyName: "Acme",
    contactName: "Ana Cruz",
    category: "Internal Team",
    phone: null,
    email: null,
    address: null,
    services: null,
    branch: null,
    employeeId: null,
    employee: null,
  };
  return { ...base, ...over };
};

test("filterContacts returns everything when there is no query or category", () => {
  const rows = [contact({ id: 1 }), contact({ id: 2 })];
  assert.equal(filterContacts(rows, "", "").length, 2);
  assert.equal(filterContacts(rows, "   ", "").length, 2);
});

test("filterContacts matches company, contact, services, email, phone, address and branch", () => {
  const rows = [
    contact({ id: 1, companyName: "Coca Cola", category: "Food & Beverages" }),
    contact({ id: 2, contactName: "Ben Reyes" }),
    contact({ id: 3, services: "Plumbing" }),
    contact({ id: 4, email: "help@luzon.com" }),
    contact({ id: 5, phone: "0917 555 1234" }),
    contact({ id: 6, address: "Makati" }),
    contact({ id: 7, branch: "Yasuo" }),
  ];
  const ids = (q: string) => filterContacts(rows, q, "").map((r) => r.id);
  assert.deepEqual(ids("coca"), [1]);
  assert.deepEqual(ids("ben"), [2]);
  assert.deepEqual(ids("plumb"), [3]);
  assert.deepEqual(ids("luzon"), [4]);
  assert.deepEqual(ids("0917"), [5]);
  assert.deepEqual(ids("makati"), [6]);
  assert.deepEqual(ids("yasuo"), [7]);
});

test("filterContacts searches the linked employee name", () => {
  const rows = [contact({ id: 1, employee: { id: 9, firstName: "Maria", lastName: "Santos" } })];
  assert.deepEqual(filterContacts(rows, "santos", "").map((r) => r.id), [1]);
});

test("filterContacts applies the category filter together with the query", () => {
  const rows = [
    contact({ id: 1, contactName: "Ana", category: "Internal Team" }),
    contact({ id: 2, contactName: "Ana", category: "Food & Beverages" }),
  ];
  assert.deepEqual(filterContacts(rows, "ana", "Food & Beverages").map((r) => r.id), [2]);
  assert.deepEqual(filterContacts(rows, "", "Internal Team").map((r) => r.id), [1]);
});

test("filterContacts is case insensitive and tolerates null fields", () => {
  const rows = [contact({ id: 1, companyName: "ACME Corp", email: null, phone: null })];
  assert.deepEqual(filterContacts(rows, "acme", "").map((r) => r.id), [1]);
  assert.deepEqual(filterContacts(rows, "zzz", ""), []);
});

test("serializePhones trims, drops blanks and joins with a comma", () => {
  assert.equal(serializePhones(["0917", " 0999 "]), "0917, 0999");
  assert.equal(serializePhones(["", "   "]), null);
  assert.equal(serializePhones([]), null);
  assert.equal(serializePhones([" single "]), "single");
});

test("parsePhones round-trips with serializePhones", () => {
  assert.deepEqual(parsePhones("0917, 0999"), ["0917", "0999"]);
  assert.deepEqual(parsePhones(null), [""]);
  assert.deepEqual(parsePhones(""), [""]);
  assert.deepEqual(parsePhones(" , , "), [""]);
  assert.equal(serializePhones(parsePhones("0917, 0999")), "0917, 0999");
});

test("contactInitials takes up to two initials", () => {
  assert.equal(contactInitials("Ana Cruz"), "AC");
  assert.equal(contactInitials("Maria Clara Santos"), "MC");
  assert.equal(contactInitials("  ana  cruz "), "AC");
  assert.equal(contactInitials(""), "?");
  assert.equal(contactInitials("   "), "?");
});

test("secondaryCategories excludes primaries and sorts the rest", () => {
  const result = secondaryCategories(["Internal Team", "Zebra", "Apple", "Delivery"]);
  assert.deepEqual(result, ["Apple", "Delivery", "Zebra"]);
  assert.deepEqual(secondaryCategories([]), []);
});

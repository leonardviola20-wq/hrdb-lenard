import assert from "node:assert/strict";
import { test } from "node:test";
import { dateInputValue, describeRecurrence } from "./tasksRecurrence";

test("dateInputValue renders a local yyyy-mm-dd date", () => {
  assert.equal(dateInputValue(new Date(2024, 0, 5)), "2024-01-05");
  assert.equal(dateInputValue(new Date(2024, 11, 31)), "2024-12-31");
});

test("describeRecurrence handles non-repeating and daily tasks", () => {
  assert.equal(describeRecurrence({ recurrence: "NONE", recurrenceAnchor: null, dueDate: null }), "Does not repeat");
  assert.equal(describeRecurrence({ recurrence: "DAILY", recurrenceAnchor: null, dueDate: null }), "Daily");
});

test("describeRecurrence names the weekday from the anchor", () => {
  // 2024-01-05 is a Friday (UTC).
  assert.equal(
    describeRecurrence({ recurrence: "WEEKLY", recurrenceAnchor: "2024-01-05T00:00:00.000Z", dueDate: null }),
    "Weekly on Friday",
  );
});

test("describeRecurrence falls back when there is no anchor", () => {
  assert.equal(
    describeRecurrence({ recurrence: "WEEKLY", recurrenceAnchor: null, dueDate: null }),
    "Weekly on same weekday",
  );
  assert.equal(
    describeRecurrence({ recurrence: "MONTHLY", recurrenceAnchor: null, dueDate: null }),
    "Monthly on day not set",
  );
});

test("describeRecurrence prefers recurrenceAnchor over dueDate", () => {
  assert.equal(
    describeRecurrence({
      recurrence: "MONTHLY",
      recurrenceAnchor: "2024-03-15T00:00:00.000Z",
      dueDate: "2024-07-01T00:00:00.000Z",
    }),
    "Monthly on day 15",
  );
});

test("describeRecurrence uses dueDate when no anchor is set", () => {
  assert.equal(
    describeRecurrence({ recurrence: "MONTHLY", recurrenceAnchor: null, dueDate: "2024-07-09T00:00:00.000Z" }),
    "Monthly on day 9",
  );
});

test("describeRecurrence covers semi-monthly", () => {
  assert.equal(
    describeRecurrence({ recurrence: "SEMI_MONTHLY", recurrenceAnchor: null, dueDate: null }),
    "Semi-monthly on the 15th and last day",
  );
});

test("describeRecurrence covers yearly", () => {
  assert.equal(
    describeRecurrence({ recurrence: "YEARLY", recurrenceAnchor: "2024-02-29T00:00:00.000Z", dueDate: null }),
    "Yearly on February 29",
  );
});

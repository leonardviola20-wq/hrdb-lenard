import test from "node:test";
import assert from "node:assert/strict";
import { applyIdOrder, dropTaskOrder, isTaskStatus, moveIdWithinOrder } from "./taskBoard";

test("isTaskStatus recognizes the three task statuses", () => {
  assert.equal(isTaskStatus("PENDING"), true);
  assert.equal(isTaskStatus("IN_PROGRESS"), true);
  assert.equal(isTaskStatus("COMPLETED"), true);
  assert.equal(isTaskStatus("ARCHIVED"), false);
});

test("moveIdWithinOrder moves a task up within the same column", () => {
  const next = moveIdWithinOrder([1, 2, 3], 3, [1, 2], 1);
  assert.deepEqual(next, [1, 3, 2]);
});

test("moveIdWithinOrder returns null for a no-op move", () => {
  assert.equal(moveIdWithinOrder([1, 2, 3], 1, [2, 3], 0), null);
  assert.equal(moveIdWithinOrder([1, 2, 3], 99, [1, 2], 0), null);
});

test("moveIdWithinOrder appends to the end of the destination column", () => {
  const next = moveIdWithinOrder([1, 2, 3, 4], 1, [2, 3, 4], 3);
  assert.deepEqual(next, [2, 3, 4, 1]);
});

test("moveIdWithinOrder inserts before the target task across columns", () => {
  const next = moveIdWithinOrder([1, 2, 3, 4], 4, [1, 2], 1);
  assert.deepEqual(next, [1, 4, 2, 3]);
});

test("moveIdWithinOrder keeps the current position for an empty destination column", () => {
  const next = moveIdWithinOrder([1, 2, 3], 2, [], 0);
  assert.equal(next, null);
});

test("dropTaskOrder moves a task to the top of another column without disturbing others", () => {
  const tasks = [
    { id: 1, status: "PENDING" },
    { id: 2, status: "PENDING" },
    { id: 3, status: "IN_PROGRESS" },
    { id: 4, status: "IN_PROGRESS" },
  ];
  // drag 2 above 3 (first In progress task)
  assert.deepEqual(dropTaskOrder(tasks, 2, "IN_PROGRESS", [3, 4], 0), [1, 2, 3, 4]);
  // drag 2 after 3
  assert.deepEqual(dropTaskOrder(tasks, 2, "IN_PROGRESS", [3, 4], 1), [1, 3, 2, 4]);
  // drag 2 after the last
  assert.deepEqual(dropTaskOrder(tasks, 2, "IN_PROGRESS", [3, 4], 2), [1, 3, 4, 2]);
  // drop on an empty column keeps the current slot
  assert.deepEqual(dropTaskOrder(tasks, 3, "COMPLETED", [], 0), [1, 2, 3, 4]);
  assert.equal(dropTaskOrder(tasks, 99, "COMPLETED", [], 0), null);
});

test("applyIdOrder restores the requested order and keeps stragglers", () => {
  const tasks = [{ id: 1 }, { id: 2 }, { id: 3 }];
  assert.deepEqual(applyIdOrder(tasks, [3, 1, 2]), [{ id: 3 }, { id: 1 }, { id: 2 }]);
  assert.deepEqual(applyIdOrder(tasks, [2]), [{ id: 2 }, { id: 1 }, { id: 3 }]);
});

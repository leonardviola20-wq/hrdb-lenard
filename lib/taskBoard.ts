/**
 * Pure helpers for the Tasks board: status columns and drag-and-drop order math.
 */

export type TaskStatus = "PENDING" | "IN_PROGRESS" | "COMPLETED";

export type TaskColumn = {
  status: TaskStatus;
  title: string;
  description: string;
  dot: string;
};

export const TASK_COLUMNS: TaskColumn[] = [
  { status: "PENDING", title: "To do", description: "Tasks waiting to be started", dot: "bg-slate-500" },
  { status: "IN_PROGRESS", title: "In progress", description: "Tasks currently being worked on", dot: "bg-blue-500" },
  { status: "COMPLETED", title: "Completed", description: "Finished tasks", dot: "bg-emerald-500" },
];

export function isTaskStatus(value: string): value is TaskStatus {
  return TASK_COLUMNS.some((column) => column.status === value);
}

/**
 * Moves `draggedId` so it sits at `targetIndex` among the ids in `order`
 * (the ids rendered in the destination column, before the insert).
 * Returns the new full id order, or null when the move is a no-op.
 */
export function moveIdWithinOrder(
  order: number[],
  draggedId: number,
  beforeIds: number[],
  targetIndex: number
): number[] | null {
  if (!order.includes(draggedId)) return null;
  const currentIndex = order.indexOf(draggedId);
  const remaining = order.filter((id) => id !== draggedId);
  const clamped = Math.max(0, Math.min(targetIndex, beforeIds.length));
  let insertAt: number;
  if (clamped < beforeIds.length) {
    insertAt = remaining.indexOf(beforeIds[clamped]);
  } else if (beforeIds.length > 0) {
    insertAt = remaining.indexOf(beforeIds[beforeIds.length - 1]) + 1;
  } else {
    // Empty column: place relative to the dragged item's current position.
    insertAt = currentIndex;
  }
  if (insertAt < 0) insertAt = remaining.length;
  const next = [...remaining];
  next.splice(insertAt, 0, draggedId);
  return next.length === order.length && next.every((id, index) => id === order[index]) ? null : next;
}

/**
 * Returns the full id order after dropping `draggedId` into `status`, positioned relative to
 * `beforeIds` (ids rendered in the destination column, dragged item excluded) at `targetIndex`.
 * The relative order of all other tasks is preserved.
 */
export function dropTaskOrder(
  tasks: { id: number; status: string }[],
  draggedId: number,
  status: string,
  beforeIds: number[],
  targetIndex: number
): number[] | null {
  const dragged = tasks.find((task) => task.id === draggedId);
  if (!dragged) return null;
  const withoutDragged = tasks.filter((task) => task.id !== draggedId).map((task) => task.id);
  const dragIndex = tasks.findIndex((task) => task.id === draggedId);
  const afterIds = beforeIds.slice(0, Math.max(0, Math.min(targetIndex, beforeIds.length)));
  const anchor = afterIds.length > 0 ? afterIds[afterIds.length - 1] : null;
  let insertAt: number;
  if (anchor !== null) {
    insertAt = withoutDragged.indexOf(anchor) + 1;
  } else {
    // Nothing precedes the dragged task in the destination order: place it first in the column.
    const columnIds = new Set(tasks.filter((task) => task.status === status && task.id !== draggedId).map((task) => task.id));
    const firstColumnIndex = withoutDragged.findIndex((id) => columnIds.has(id));
    insertAt = firstColumnIndex >= 0 ? firstColumnIndex : Math.min(dragIndex, withoutDragged.length);
  }
  const next = [...withoutDragged];
  next.splice(insertAt, 0, draggedId);
  return next;
}

/** Reorders a task list according to the given id order; unknown ids are kept at the end. */
export function applyIdOrder<T extends { id: number }>(tasks: T[], idOrder: number[]): T[] {
  const byId = new Map(tasks.map((task) => [task.id, task]));
  const ordered = idOrder.flatMap((id) => {
    const task = byId.get(id);
    if (!task) return [];
    byId.delete(id);
    return [task];
  });
  return [...ordered, ...byId.values()];
}

/**
 * Pure helpers and shared types for the tasks page.
 *
 * Previously declared inside app/tasks/page.tsx. describeRecurrence encodes reminder rules
 * that were untested, so it is covered here instead.
 */
import type { TaskRecurrence } from "./taskRecurrence";

export type { TaskRecurrence };

export type TaskReschedule = {
  id: number;
  previousDueDate: string | null;
  newDueDate: string | null;
  reason: string;
  createdAt: string;
};

export type TaskPrerequisite = { id: number; title: string; isCompleted: boolean; createdAt: string };

export type Task = {
  id: number;
  title: string;
  description: string | null;
  status: "PENDING" | "IN_PROGRESS" | "COMPLETED";
  priority: "LOW" | "MEDIUM" | "HIGH";
  category: string | null;
  notes: string | null;
  recurrence: TaskRecurrence;
  recurrenceAnchor: string | null;
  isFlagged: boolean;
  dueDate: string | null;
  createdAt: string;
  rescheduleHistory: TaskReschedule[];
  prerequisites: TaskPrerequisite[];
};

export type TaskForm = {
  title: string;
  description: string;
  priority: Task["priority"];
  category: string;
  notes: string;
  recurrence: TaskRecurrence;
  repeatDay: string;
  repeatMonth: string;
  isFlagged: boolean;
  dueDate: string;
};

export const emptyTaskForm: TaskForm = {
  title: "",
  description: "",
  priority: "MEDIUM",
  category: "",
  notes: "",
  recurrence: "NONE",
  repeatDay: "",
  repeatMonth: "",
  isFlagged: false,
  dueDate: "",
};

/** Local yyyy-mm-dd for the given date. */
export function dateInputValue(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/** Human description of a task's repeat rule, anchored to its recurrence date or due date. */
export function describeRecurrence(task: Pick<Task, "recurrence" | "recurrenceAnchor" | "dueDate">): string {
  const anchor = task.recurrenceAnchor
    ? new Date(task.recurrenceAnchor)
    : task.dueDate
      ? new Date(task.dueDate)
      : null;
  if (task.recurrence === "NONE") return "Does not repeat";
  if (task.recurrence === "DAILY") return "Daily";
  if (task.recurrence === "WEEKLY") {
    const weekday = anchor
      ? new Intl.DateTimeFormat("en-US", { weekday: "long", timeZone: "UTC" }).format(anchor)
      : "same weekday";
    return `Weekly on ${weekday}`;
  }
  if (task.recurrence === "SEMI_MONTHLY") return "Semi-monthly on the 15th and last day";
  if (task.recurrence === "MONTHLY") return `Monthly on day ${anchor?.getUTCDate() ?? "not set"}`;
  const month = anchor
    ? new Intl.DateTimeFormat("en-US", { month: "long", timeZone: "UTC" }).format(anchor)
    : "month not set";
  return `Yearly on ${month} ${anchor?.getUTCDate() ?? ""}`.trim();
}

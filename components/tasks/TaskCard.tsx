"use client";

import type { DragEvent } from "react";
import {
  ArrowUturnLeftIcon,
  CalendarDaysIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  CheckCircleIcon,
  EllipsisHorizontalIcon,
  EyeIcon,
  FlagIcon,
  PencilSquareIcon,
  PlayIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import type { Task } from "@/lib/tasksRecurrence";
import type { TaskStatus } from "@/lib/taskBoard";

export const priorityStyle: Record<Task["priority"], string> = {
  HIGH: "bg-rose-100 text-rose-700",
  MEDIUM: "bg-amber-100 text-amber-700",
  LOW: "bg-indigo-100 text-indigo-700",
};

type TaskCardProps = {
  task: Task;
  busy: boolean;
  menuOpen: boolean;
  dragging: boolean;
  dropIndicator: "before" | "after" | null;
  canMoveUp: boolean;
  canMoveDown: boolean;
  isOverdue: (task: Task) => boolean;
  onToggleMenu: () => void;
  onDelete: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onView: () => void;
  onEdit: () => void;
  onPostpone: () => void;
  onStatus: (status?: TaskStatus) => void;
  onDragStart: (event: DragEvent<HTMLElement>) => void;
  onDragEnd: () => void;
  onDragOver: (event: DragEvent<HTMLElement>) => void;
  onDrop: (event: DragEvent<HTMLElement>) => void;
};

export default function TaskCard({
  task,
  busy,
  menuOpen,
  dragging,
  dropIndicator,
  canMoveUp,
  canMoveDown,
  isOverdue,
  onToggleMenu,
  onDelete,
  onMoveUp,
  onMoveDown,
  onView,
  onEdit,
  onPostpone,
  onStatus,
  onDragStart,
  onDragEnd,
  onDragOver,
  onDrop,
}: TaskCardProps) {
  const completedPrerequisites = task.prerequisites.filter((prerequisite) => prerequisite.isCompleted).length;
  const incompletePrerequisites = task.prerequisites.length - completedPrerequisites;
  const prerequisiteProgress = task.prerequisites.length > 0
    ? Math.round((completedPrerequisites / task.prerequisites.length) * 50)
    : 0;
  const progress = task.status === "COMPLETED"
    ? 100
    : task.status === "IN_PROGRESS"
      ? 50 + prerequisiteProgress
      : prerequisiteProgress;

  return (
    <article
      draggable
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onDragOver={onDragOver}
      onDrop={onDrop}
      className={`flex cursor-grab flex-col rounded-xl border bg-white p-3 shadow-sm transition active:cursor-grabbing ${dropIndicator === "before"
          ? "border-blue-500 ring-2 ring-blue-200"
          : dropIndicator === "after"
            ? "border-blue-500 ring-2 ring-blue-100"
            : "border-slate-200 hover:border-slate-300"
        } ${dragging ? "opacity-50" : ""}`}
    >
      <div className="mb-2 flex flex-wrap items-center gap-1.5">
        <span className={`rounded-md px-2 py-1 text-[11px] font-semibold ${priorityStyle[task.priority]}`}>{task.priority}</span>
        {task.isFlagged && <span className="inline-flex items-center gap-1 rounded-md bg-rose-100 px-2 py-1 text-[11px] font-semibold text-rose-700"><FlagIcon className="h-3 w-3" /> Flagged</span>}
        {task.recurrence && task.recurrence !== "NONE" && <span className="rounded-md bg-blue-100 px-2 py-1 text-[11px] font-semibold text-blue-700">{task.recurrence.charAt(0) + task.recurrence.slice(1).toLowerCase()}</span>}
        {task.category && <span className="rounded-md bg-fuchsia-100 px-2 py-1 text-[11px] font-semibold text-fuchsia-700">{task.category}</span>}
        {task.dueDate && <span className={isOverdue(task) ? "rounded-md bg-rose-100 px-2 py-1 text-[11px] font-semibold text-rose-700" : "rounded-md bg-slate-100 px-2 py-1 text-[11px] font-semibold text-slate-700"}>Due {new Date(task.dueDate).toLocaleDateString()}</span>}
        {task.rescheduleHistory.length > 0 && <span title={task.rescheduleHistory[0].reason} className="rounded-md bg-orange-100 px-2 py-1 text-[11px] font-semibold text-orange-700">Rescheduled</span>}
        {incompletePrerequisites > 0 && <span className="rounded-md bg-amber-100 px-2 py-1 text-[11px] font-semibold text-amber-800">Prerequisites</span>}
        {task.status !== "COMPLETED" && (
          <div className="ml-auto flex items-center gap-0.5 rounded-md border border-slate-200 bg-slate-50 p-0.5">
            <button
              type="button"
              aria-label="Move task up"
              disabled={busy || !canMoveUp}
              onMouseDown={(event) => event.stopPropagation()}
              onClick={onMoveUp}
              className="rounded p-0.5 text-slate-500 hover:bg-white hover:text-slate-700 disabled:cursor-not-allowed disabled:opacity-30"
            >
              <ChevronUpIcon className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="Move task down"
              disabled={busy || !canMoveDown}
              onMouseDown={(event) => event.stopPropagation()}
              onClick={onMoveDown}
              className="rounded p-0.5 text-slate-500 hover:bg-white hover:text-slate-700 disabled:cursor-not-allowed disabled:opacity-30"
            >
              <ChevronDownIcon className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
      <div className="flex items-start justify-between gap-2">
        <h3 className={`font-semibold leading-6 ${task.status === "COMPLETED" ? "text-slate-500 line-through" : "text-slate-900"}`}>{task.title}</h3>
        <div className="flex shrink-0 items-center gap-1">
          <div className="relative">
            <button
              type="button"
              aria-label="Task actions"
              aria-expanded={menuOpen}
              onMouseDown={(event) => event.stopPropagation()}
              onClick={onToggleMenu}
              className="rounded-md p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-700"
            >
              <EllipsisHorizontalIcon className="h-5 w-5" />
            </button>
            {menuOpen && <div onClick={(event) => event.stopPropagation()} className="absolute right-0 z-10 mt-1 w-32 rounded-lg border border-slate-200 bg-white p-1 text-sm shadow-lg">
              <button type="button" disabled={busy} onClick={onDelete} className="w-full rounded px-2 py-1.5 text-left font-medium text-rose-700 hover:bg-rose-50 disabled:opacity-50">Delete</button>
            </div>}
          </div>
        </div>
      </div>
      {task.prerequisites.length > 0 && <p className={`mt-1 text-xs ${incompletePrerequisites > 0 ? "text-amber-800" : "text-slate-600"}`}>
        Prerequisites: {completedPrerequisites}/{task.prerequisites.length} complete
      </p>}
      {task.description && <p className="mt-2 line-clamp-3 text-sm leading-5 text-slate-700">{task.description}</p>}
      {task.notes && <p className="mt-2 line-clamp-2 whitespace-pre-wrap text-xs leading-5 text-slate-600">Note: {task.notes}</p>}
      <div className="mt-auto pt-3">
        <div className="mb-1 flex justify-between text-xs font-medium text-slate-600"><span>Progress</span><span>{progress}%</span></div>
        <div className="h-1.5 overflow-hidden rounded-full bg-slate-200"><div className="h-full rounded-full bg-blue-500 transition-all" style={{ width: `${progress}%` }} /></div>
      </div>
      <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5">
        <span className="text-xs text-slate-600">{new Date(task.createdAt).toLocaleDateString()}</span>
        <div className="flex gap-1">
          <button type="button" aria-label="View task" title="View task" onMouseDown={(event) => event.stopPropagation()} onClick={onView} className="rounded-md p-1 text-blue-600 hover:bg-blue-50">
            <EyeIcon className="h-4 w-4" />
          </button>
          <button type="button" aria-label="Edit task" title="Edit task" disabled={busy} onMouseDown={(event) => event.stopPropagation()} onClick={onEdit} className="rounded-md p-1 text-slate-600 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50">
            <PencilSquareIcon className="h-4 w-4" />
          </button>
          {task.status !== "COMPLETED" && (
            <button type="button" aria-label="Postpone task" title="Postpone task" disabled={busy} onMouseDown={(event) => event.stopPropagation()} onClick={onPostpone} className="rounded-md p-1 text-amber-700 hover:bg-amber-50 disabled:opacity-50"><CalendarDaysIcon className="h-4 w-4" /></button>
          )}
          {task.status === "PENDING" && <button type="button" aria-label="Start task" title="Start task" disabled={busy} onMouseDown={(event) => event.stopPropagation()} onClick={() => onStatus("IN_PROGRESS")} className="rounded-md p-1 text-blue-600 hover:bg-blue-50 disabled:opacity-30"><PlayIcon className="h-4 w-4" /></button>}
          {task.status === "IN_PROGRESS" && (
            <>
              <button type="button" aria-label="Cancel task" title="Cancel task" disabled={busy} onMouseDown={(event) => event.stopPropagation()} onClick={() => onStatus("PENDING")} className="rounded-md p-1 text-slate-600 hover:bg-slate-100 disabled:opacity-50"><XMarkIcon className="h-4 w-4" /></button>
              <button type="button" aria-label="Complete task" title={incompletePrerequisites > 0 ? "Complete prerequisites first" : "Complete task"} disabled={busy || incompletePrerequisites > 0} onMouseDown={(event) => event.stopPropagation()} onClick={() => onStatus("COMPLETED")} className="rounded-md p-1 text-emerald-600 hover:bg-emerald-50 disabled:opacity-30"><CheckCircleIcon className="h-4 w-4" /></button>
            </>
          )}
          {task.status === "COMPLETED" && <button type="button" aria-label="Reopen task" title="Reopen task" disabled={busy} onMouseDown={(event) => event.stopPropagation()} onClick={() => onStatus("PENDING")} className="rounded-md p-1 text-slate-600 hover:bg-slate-100 disabled:opacity-50"><ArrowUturnLeftIcon className="h-4 w-4" /></button>}
        </div>
      </div>
    </article>
  );
}

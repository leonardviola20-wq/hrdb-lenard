"use client";

import { useState, type DragEvent } from "react";
import type { Task } from "@/lib/tasksRecurrence";
import { TASK_COLUMNS, type TaskStatus } from "@/lib/taskBoard";
import TaskCard from "./TaskCard";

type DragInfo = { taskId: number };
type DropTarget = { status: TaskStatus; taskId: number; position: "before" | "after" } | { status: TaskStatus; taskId: null };

type TaskBoardProps = {
  tasks: Task[];
  filter: string;
  busyTaskId: number | null;
  openMenuTaskId: number | null;
  isOverdue: (task: Task) => boolean;
  onToggleMenu: (taskId: number | null) => void;
  onDelete: (taskId: number) => void;
  onMove: (task: Task, direction: "up" | "down", orderedGroup: Task[]) => void;
  onView: (task: Task) => void;
  onEdit: (task: Task) => void;
  onPostpone: (task: Task) => void;
  onStatus: (task: Task, status?: TaskStatus) => void;
  onDropTask: (taskId: number, status: TaskStatus, beforeIds: number[], targetIndex: number) => void;
};

export default function TaskBoard({
  tasks,
  filter,
  busyTaskId,
  openMenuTaskId,
  isOverdue,
  onToggleMenu,
  onDelete,
  onMove,
  onView,
  onEdit,
  onPostpone,
  onStatus,
  onDropTask,
}: TaskBoardProps) {
  const [dragging, setDragging] = useState<DragInfo | null>(null);
  const [dropTarget, setDropTarget] = useState<DropTarget | null>(null);

  const columnTasksFor = (status: TaskStatus) => tasks.filter((task) => task.status === status);

  const clearDrag = () => {
    setDragging(null);
    setDropTarget(null);
  };

  const handleDragStart = (event: DragEvent<HTMLElement>, task: Task) => {
    setDragging({ taskId: task.id });
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", String(task.id));
  };

  const handleDragOverCard = (event: DragEvent<HTMLElement>, status: TaskStatus, taskId: number) => {
    if (!dragging || dragging.taskId === taskId) return;
    event.preventDefault();
    event.stopPropagation();
    event.dataTransfer.dropEffect = "move";
    const rect = event.currentTarget.getBoundingClientRect();
    const position = event.clientY < rect.top + rect.height / 2 ? "before" : "after";
    setDropTarget((current) =>
      current && current.status === status && current.taskId === taskId && current.position === position
        ? current
        : { status, taskId, position }
    );
  };

  const handleDragOverColumn = (event: DragEvent<HTMLElement>, status: TaskStatus) => {
    if (!dragging) return;
    event.preventDefault();
    if (!dropTarget || dropTarget.status !== status) setDropTarget({ status, taskId: null });
  };

  const handleDropOnCard = (event: DragEvent<HTMLElement>, status: TaskStatus, cardTaskId: number) => {
    event.preventDefault();
    event.stopPropagation();
    if (!dragging || dragging.taskId === cardTaskId) {
      clearDrag();
      return;
    }
    const draggedTask = tasks.find((task) => task.id === dragging.taskId);
    if (!draggedTask) {
      clearDrag();
      return;
    }
    const columnTasks = columnTasksFor(status);
    const beforeIds = columnTasks.filter((task) => task.id !== dragging.taskId);
    let targetIndex = beforeIds.findIndex((task) => task.id === cardTaskId);
    if (targetIndex < 0) targetIndex = beforeIds.length;
    if (dropTarget?.status === status && dropTarget.taskId === cardTaskId && dropTarget.position === "after") {
      targetIndex += 1;
    }
    onDropTask(draggedTask.id, status, beforeIds.map((task) => task.id), targetIndex);
    clearDrag();
  };

  const handleDropOnColumn = (event: DragEvent<HTMLElement>, status: TaskStatus) => {
    event.preventDefault();
    if (dragging) {
      const beforeIds = columnTasksFor(status).filter((task) => task.id !== dragging.taskId).map((task) => task.id);
      onDropTask(dragging.taskId, status, beforeIds, beforeIds.length);
    }
    clearDrag();
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-contain rounded-xl border border-slate-200 bg-slate-50 p-3 sm:p-4 md:flex-row md:overflow-hidden">
      {TASK_COLUMNS.map((column) => {
        const columnTasks = columnTasksFor(column.status);
        const hasVisibleTasks = tasks.some((task) => task.status === column.status);
        if (filter !== "ALL" && !hasVisibleTasks) return null;
        const isColumnDropTarget = dropTarget?.status === column.status;
        return (
          <section
            key={column.status}
            aria-label={`${column.title} column`}
            data-status={column.status}
            className="flex min-w-0 flex-col md:min-h-0 md:flex-1 md:basis-0"
          >
            <div className="mb-2 flex shrink-0 items-start justify-between px-1">
              <div>
                <div className="flex items-center gap-2">
                  <span className={`h-2.5 w-2.5 rounded-full ${column.dot}`} />
                  <h2 className="font-semibold text-slate-900">{column.title}</h2>
                  <span className="rounded-full border border-slate-200 bg-white px-1.5 py-0.5 text-xs font-semibold text-slate-700">{columnTasks.length}</span>
                </div>
                <p className="mt-1 text-xs text-slate-600">{column.description}</p>
              </div>
            </div>
            <div
              onDragOver={(event) => handleDragOverColumn(event, column.status)}
              onDrop={(event) => handleDropOnColumn(event, column.status)}
              className={`flex min-w-0 flex-1 flex-col gap-2.5 rounded-xl border p-2.5 transition md:min-h-0 md:overflow-y-auto md:overscroll-contain ${isColumnDropTarget ? "border-blue-300 bg-blue-50/60" : "border-slate-200 bg-slate-100/70"
                }`}
            >

              {columnTasks.length === 0 ? (
                <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white/60 p-5 text-center text-sm text-slate-600">
                  {tasks.length === 0 ? "No tasks here" : "Drag a task here"}
                </div>
              ) : columnTasks.map((task, index) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  busy={busyTaskId === task.id}
                  menuOpen={openMenuTaskId === task.id}
                  dragging={dragging?.taskId === task.id}
                  dropIndicator={dropTarget?.status === column.status && dropTarget.taskId === task.id ? dropTarget.position : null}
                  canMoveUp={index > 0}
                  canMoveDown={index < columnTasks.length - 1}
                  isOverdue={isOverdue}
                  onToggleMenu={() => onToggleMenu(openMenuTaskId === task.id ? null : task.id)}
                  onDelete={() => { onToggleMenu(null); onDelete(task.id); }}
                  onMoveUp={() => onMove(task, "up", columnTasks)}
                  onMoveDown={() => onMove(task, "down", columnTasks)}
                  onView={() => onView(task)}
                  onEdit={() => onEdit(task)}
                  onPostpone={() => onPostpone(task)}
                  onStatus={(status) => onStatus(task, status)}
                  onDragStart={(event) => handleDragStart(event, task)}
                  onDragEnd={clearDrag}
                  onDragOver={(event) => handleDragOverCard(event, column.status, task.id)}
                  onDrop={(event) => handleDropOnCard(event, column.status, task.id)}
                />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}

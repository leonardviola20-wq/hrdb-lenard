"use client";

import { EllipsisVerticalIcon, PencilSquareIcon, PlusIcon, TrashIcon } from "@heroicons/react/24/outline";
import { createPortal } from "react-dom";
import { useCallback, useEffect, useRef, useState } from "react";

type CategoryActionsMenuProps = {
  categoryId: number;
  categoryName: string;
  canAddSubCategory: boolean;
  onAddSubCategory: () => void;
  onEdit: () => void;
  onDelete: () => void;
};

const MENU_HEIGHT = 120;
const MENU_WIDTH = 192;

export function CategoryActionsMenu({
  categoryId,
  categoryName,
  canAddSubCategory,
  onAddSubCategory,
  onEdit,
  onDelete,
}: CategoryActionsMenuProps) {
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;

    const rect = trigger.getBoundingClientRect();
    const gap = 4;
    const canOpenBelow = window.innerHeight - rect.bottom >= MENU_HEIGHT + gap;
    const top = canOpenBelow ? rect.bottom + gap : rect.top - MENU_HEIGHT - gap;
    setPosition({
      top: Math.max(gap, Math.min(top, window.innerHeight - MENU_HEIGHT - gap)),
      left: Math.max(gap, Math.min(rect.right - MENU_WIDTH, window.innerWidth - MENU_WIDTH - gap)),
    });
  }, []);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (
        event.target instanceof Node
        && !triggerRef.current?.contains(event.target)
        && !menuRef.current?.contains(event.target)
      ) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    updatePosition();
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, updatePosition]);

  const closeAndRun = (action: () => void) => {
    setOpen(false);
    action();
  };

  return (
    <div className="flex shrink-0 justify-end">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => {
          if (open) {
            setOpen(false);
          } else {
            updatePosition();
            setOpen(true);
          }
        }}
        aria-label={`Actions for ${categoryName}`}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={`category-actions-${categoryId}`}
        title="Category actions"
        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
      >
        <EllipsisVerticalIcon aria-hidden="true" className="h-5 w-5" />
      </button>
      {open && typeof document !== "undefined" && createPortal(
        <div
          ref={menuRef}
          id={`category-actions-${categoryId}`}
          role="menu"
          aria-label={`Actions for ${categoryName}`}
          className="fixed z-[60] w-48 rounded-lg border border-slate-200 bg-white py-1 text-left shadow-lg"
          style={{ top: position.top, left: position.left }}
        >
          <button
            type="button"
            role="menuitem"
            disabled={!canAddSubCategory}
            onClick={() => closeAndRun(onAddSubCategory)}
            className="flex w-full items-center gap-2 px-3 py-2 text-sm text-blue-700 hover:bg-blue-50 disabled:cursor-not-allowed disabled:text-slate-400"
          >
            <PlusIcon aria-hidden="true" className="h-4 w-4" />
            Add Sub-category
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => closeAndRun(onEdit)}
            className="flex w-full items-center gap-2 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
          >
            <PencilSquareIcon aria-hidden="true" className="h-4 w-4" />
            Edit
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => closeAndRun(onDelete)}
            className="flex w-full items-center gap-2 px-3 py-2 text-sm text-rose-700 hover:bg-rose-50"
          >
            <TrashIcon aria-hidden="true" className="h-4 w-4" />
            Delete
          </button>
        </div>,
        document.body,
      )}
    </div>
  );
}

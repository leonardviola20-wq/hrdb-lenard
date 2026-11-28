"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { ChatBubbleLeftRightIcon } from "@heroicons/react/24/outline";

type ChatWidgetLauncherProps = {
  isOpen: boolean;
  unreadCount: number;
  onToggle: () => void;
};

type LauncherPosition = { left: number; top: number };
type DragState = { pointerId: number; startX: number; startY: number; offsetX: number; offsetY: number; moved: boolean };

const LAUNCHER_SIZE = 56;
const VIEWPORT_MARGIN = 16;
const DRAG_THRESHOLD = 5;

function clampLauncherPosition(left: number, top: number): LauncherPosition {
  return {
    left: Math.min(Math.max(VIEWPORT_MARGIN, left), Math.max(VIEWPORT_MARGIN, window.innerWidth - LAUNCHER_SIZE - VIEWPORT_MARGIN)),
    top: Math.min(Math.max(VIEWPORT_MARGIN, top), Math.max(VIEWPORT_MARGIN, window.innerHeight - LAUNCHER_SIZE - VIEWPORT_MARGIN)),
  };
}

export function ChatWidgetLauncher({ isOpen, unreadCount, onToggle }: ChatWidgetLauncherProps) {
  const [position, setPosition] = useState<LauncherPosition | null>(null);
  const dragStateRef = useRef<DragState | null>(null);
  const suppressNextClickRef = useRef(false);

  useEffect(() => {
    const clampCurrentPosition = () => {
      setPosition((current) => current ? clampLauncherPosition(current.left, current.top) : null);
    };

    window.addEventListener("resize", clampCurrentPosition);
    return () => window.removeEventListener("resize", clampCurrentPosition);
  }, []);

  const handlePointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    if (!event.isPrimary || event.button !== 0) return;

    const bounds = event.currentTarget.getBoundingClientRect();
    dragStateRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      offsetX: event.clientX - bounds.left,
      offsetY: event.clientY - bounds.top,
      moved: false,
    };
    suppressNextClickRef.current = false;
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: PointerEvent<HTMLButtonElement>) => {
    const dragState = dragStateRef.current;
    if (!dragState || dragState.pointerId !== event.pointerId) return;

    if (!dragState.moved && Math.hypot(event.clientX - dragState.startX, event.clientY - dragState.startY) < DRAG_THRESHOLD) return;

    dragState.moved = true;
    setPosition(clampLauncherPosition(event.clientX - dragState.offsetX, event.clientY - dragState.offsetY));
  };

  const handlePointerUp = (event: PointerEvent<HTMLButtonElement>) => {
    const dragState = dragStateRef.current;
    if (!dragState || dragState.pointerId !== event.pointerId) return;

    suppressNextClickRef.current = dragState.moved;
    dragStateRef.current = null;
  };

  const handlePointerCancel = (event: PointerEvent<HTMLButtonElement>) => {
    if (dragStateRef.current?.pointerId !== event.pointerId) return;
    dragStateRef.current = null;
    suppressNextClickRef.current = false;
  };

  return (
    <button
      type="button"
      onClick={(event) => {
        if (suppressNextClickRef.current) {
          suppressNextClickRef.current = false;
          if (event.detail > 0) {
            event.preventDefault();
            return;
          }
        }
        onToggle();
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerCancel}
      aria-label={isOpen ? "Minimize chat widget" : `Open team chat${unreadCount ? `, ${unreadCount} unread` : ""}`}
      aria-expanded={isOpen}
      style={position ? { left: position.left, top: position.top } : undefined}
      className={`fixed z-50 flex h-14 w-14 touch-none select-none cursor-grab items-center justify-center rounded-full bg-blue-900 text-white shadow-xl transition hover:scale-105 hover:bg-blue-800 active:cursor-grabbing focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 ${position ? "" : "bottom-5 right-4 sm:right-6"}`}
    >
      <ChatBubbleLeftRightIcon className="h-6 w-6" aria-hidden="true" />
      {unreadCount > 0 && (
        <span aria-label={`${unreadCount} unread messages`} className="absolute -right-1 -top-1 flex h-6 min-w-6 items-center justify-center rounded-full border-2 border-white bg-rose-600 px-1 text-xs font-bold text-white">
          {unreadCount > 9 ? "9+" : unreadCount}
        </span>
      )}
    </button>
  );
}

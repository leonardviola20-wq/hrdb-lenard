"use client";

import { useEffect, useRef } from "react";

/**
 * Escape-to-close + initial focus for a modal dialog. The ref is attached to the
 * element that should receive focus when the dialog opens (typically the primary
 * or cancel button), and Escape invokes `onClose` once per open.
 */
export function useAttendanceDialog<T extends HTMLElement = HTMLButtonElement>(
  open: boolean,
  onClose: () => void,
) {
  const focusRef = useRef<T>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;
    focusRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCloseRef.current();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return focusRef;
}

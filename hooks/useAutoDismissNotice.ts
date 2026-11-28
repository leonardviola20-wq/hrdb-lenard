"use client";

import { useEffect, useRef } from "react";
import { scheduleAutoDismissNotice } from "@/lib/autoDismissNotice";

export function useAutoDismissNotice(notice: string, onDismiss: () => void) {
  const onDismissRef = useRef(onDismiss);

  useEffect(() => {
    onDismissRef.current = onDismiss;
  }, [onDismiss]);

  useEffect(() => {
    if (!notice) return;
    return scheduleAutoDismissNotice(() => onDismissRef.current());
  }, [notice]);
}

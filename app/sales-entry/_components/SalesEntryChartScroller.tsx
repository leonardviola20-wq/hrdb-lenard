"use client";

import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";

/**
 * Drag-to-pan scroller for the analytics charts: scrollbars are hidden and the
 * user pans both axes by dragging with the left mouse button (touch keeps native scrolling).
 */
export function SalesEntryChartScroller({
  children,
  onHeightChange,
}: {
  children: ReactNode;
  onHeightChange?: (height: number) => void;
}) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    startScrollLeft: number;
    startScrollTop: number;
  } | null>(null);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller || !onHeightChange) return;
    const report = () => onHeightChange(scroller.clientHeight);
    report();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", report);
      return () => window.removeEventListener("resize", report);
    }
    const observer = new ResizeObserver(report);
    observer.observe(scroller);
    return () => observer.disconnect();
  }, [onHeightChange]);

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "touch" || event.button !== 0) return;
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const canPanX = scroller.scrollWidth > scroller.clientWidth;
    const canPanY = scroller.scrollHeight > scroller.clientHeight;
    if (!canPanX && !canPanY) return;
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startScrollLeft: scroller.scrollLeft,
      startScrollTop: scroller.scrollTop,
    };
    setDragging(true);
    scroller.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    const scroller = scrollerRef.current;
    if (!drag || !scroller || drag.pointerId !== event.pointerId) return;
    scroller.scrollLeft = drag.startScrollLeft - (event.clientX - drag.startX);
    scroller.scrollTop = drag.startScrollTop - (event.clientY - drag.startY);
  };

  const endDrag = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    const scroller = scrollerRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    dragRef.current = null;
    setDragging(false);
    if (scroller?.hasPointerCapture(event.pointerId)) scroller.releasePointerCapture(event.pointerId);
  };

  return (
    <div
      ref={scrollerRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      className={`min-h-0 min-w-0 flex-1 touch-pan-x touch-pan-y overflow-auto overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${dragging ? "cursor-grabbing select-none" : "cursor-grab"}`}
    >
      {children}
    </div>
  );
}

import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ChatWidgetLauncher } from "./ChatWidgetLauncher";

const originalInnerWidth = Object.getOwnPropertyDescriptor(window, "innerWidth");
const originalInnerHeight = Object.getOwnPropertyDescriptor(window, "innerHeight");
const originalSetPointerCapture = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "setPointerCapture");

function dispatchPointerEvent(target: HTMLElement, type: string, values: Record<string, number | boolean>) {
  const event = new Event(type, { bubbles: true, cancelable: true });
  Object.entries(values).forEach(([key, value]) => Object.defineProperty(event, key, { configurable: true, value }));
  fireEvent(target, event);
}

function dragLauncher(button: HTMLElement, toX: number, toY: number) {
  dispatchPointerEvent(button, "pointerdown", { pointerId: 1, isPrimary: true, button: 0, clientX: 10, clientY: 10 });
  dispatchPointerEvent(button, "pointermove", { pointerId: 1, isPrimary: true, button: 0, clientX: toX, clientY: toY });
  dispatchPointerEvent(button, "pointerup", { pointerId: 1, isPrimary: true, button: 0, clientX: toX, clientY: toY });
}

beforeEach(() => {
  Object.defineProperty(window, "innerWidth", { configurable: true, value: 390 });
  Object.defineProperty(window, "innerHeight", { configurable: true, value: 844 });
  Object.defineProperty(HTMLElement.prototype, "setPointerCapture", { configurable: true, value: vi.fn() });
});

afterEach(() => {
  cleanup();
  if (originalInnerWidth) Object.defineProperty(window, "innerWidth", originalInnerWidth);
  if (originalInnerHeight) Object.defineProperty(window, "innerHeight", originalInnerHeight);
  if (originalSetPointerCapture) {
    Object.defineProperty(HTMLElement.prototype, "setPointerCapture", originalSetPointerCapture);
  } else {
    Reflect.deleteProperty(HTMLElement.prototype, "setPointerCapture");
  }
});

describe("ChatWidgetLauncher", () => {
  it("opens on click when the launcher is not dragged", () => {
    const onToggle = vi.fn();
    render(<ChatWidgetLauncher isOpen={false} unreadCount={0} onToggle={onToggle} />);

    fireEvent.click(screen.getByRole("button", { name: "Open team chat" }));

    expect(onToggle).toHaveBeenCalledOnce();
  });

  it("clamps drags to the viewport and suppresses the click after dragging", () => {
    const onToggle = vi.fn();
    render(<ChatWidgetLauncher isOpen={false} unreadCount={0} onToggle={onToggle} />);
    const button = screen.getByRole("button", { name: "Open team chat" });

    dragLauncher(button, 0, 0);

    expect(button).toHaveStyle({ left: "16px", top: "16px" });
    dragLauncher(button, 1000, 1000);
    expect(button).toHaveStyle({ left: "318px", top: "772px" });

    fireEvent.click(button, { detail: 1 });
    expect(onToggle).not.toHaveBeenCalled();

    fireEvent.click(button, { detail: 0 });
    expect(onToggle).toHaveBeenCalledOnce();
  });

  it("resets to its default corner when remounted", () => {
    const onToggle = vi.fn();
    const view = render(<ChatWidgetLauncher isOpen={false} unreadCount={0} onToggle={onToggle} />);
    const button = screen.getByRole("button", { name: "Open team chat" });

    dragLauncher(button, 100, 100);
    expect(button.style.left).toBe("90px");

    view.unmount();
    render(<ChatWidgetLauncher isOpen={false} unreadCount={0} onToggle={onToggle} />);

    const resetButton = screen.getByRole("button", { name: "Open team chat" });
    expect(resetButton.style.left).toBe("");
    expect(resetButton.className).toContain("bottom-5 right-4");
  });
});

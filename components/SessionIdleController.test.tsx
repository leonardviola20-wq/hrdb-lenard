import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  SESSION_ACTIVITY_STORAGE_KEY,
  SESSION_IDLE_TIMEOUT_MS,
  SESSION_WARNING_THRESHOLD_MS,
} from "@/lib/sessionIdle";
import { SessionIdleController } from "./SessionIdleController";

const onSessionExpired = vi.fn(async () => {});

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-11-23T00:00:00.000Z"));
  window.localStorage.clear();
  onSessionExpired.mockClear();
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, status: 200 }));
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

describe("SessionIdleController", () => {
  it("warns at four minutes and resets the countdown on activity", async () => {
    render(<SessionIdleController onSessionExpired={onSessionExpired} />);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(SESSION_WARNING_THRESHOLD_MS);
    });
    expect(screen.getByRole("alertdialog")).toBeTruthy();

    fireEvent.keyDown(window, { key: "a" });
    expect(screen.queryByRole("alertdialog")).toBeNull();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(SESSION_WARNING_THRESHOLD_MS);
    });
    expect(screen.getByRole("alertdialog")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Stay signed in" }));
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(onSessionExpired).not.toHaveBeenCalled();
  });

  it("logs out after five minutes without activity", async () => {
    render(<SessionIdleController onSessionExpired={onSessionExpired} />);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(SESSION_IDLE_TIMEOUT_MS);
    });

    expect(onSessionExpired).toHaveBeenCalledOnce();
  });

  it("resets the idle warning when another tab reports activity", async () => {
    render(<SessionIdleController onSessionExpired={onSessionExpired} />);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(SESSION_WARNING_THRESHOLD_MS);
    });
    expect(screen.getByRole("alertdialog")).toBeTruthy();

    fireEvent(
      window,
      new StorageEvent("storage", {
        key: SESSION_ACTIVITY_STORAGE_KEY,
        newValue: String(Date.now()),
      }),
    );

    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(onSessionExpired).not.toHaveBeenCalled();
  });

  it("pauses the idle logout while the print dialog is open and resumes after", async () => {
    render(<SessionIdleController onSessionExpired={onSessionExpired} />);

    // Simulate the browser opening the print dialog (no input events fire then).
    fireEvent(window, new Event("beforeprint"));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(SESSION_IDLE_TIMEOUT_MS * 3);
    });
    expect(onSessionExpired).not.toHaveBeenCalled();

    // Dialog closes → the idle clock resumes from the time the print ended.
    fireEvent(window, new Event("afterprint"));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(SESSION_WARNING_THRESHOLD_MS);
    });
    expect(screen.getByRole("alertdialog")).toBeTruthy();
    expect(onSessionExpired).not.toHaveBeenCalled();
  });

  it("does not show the idle warning while the print dialog is open", async () => {
    render(<SessionIdleController onSessionExpired={onSessionExpired} />);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(SESSION_WARNING_THRESHOLD_MS - 5000);
    });
    fireEvent(window, new Event("beforeprint"));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(10_000);
    });
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });
});

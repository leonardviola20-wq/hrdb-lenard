import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  SESSION_ACTIVITY_STORAGE_KEY,
  SESSION_ADMIN_IDLE_TIMEOUT_MS,
  SESSION_IDLE_TIMEOUT_MS,
  SESSION_WARNING_LEAD_MS,
} from "@/lib/sessionIdle";
import { SessionIdleController } from "./SessionIdleController";

const onSessionExpired = vi.fn(async () => { });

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
  it("warns two minutes before logout and resets the countdown on activity", async () => {
    render(<SessionIdleController onSessionExpired={onSessionExpired} />);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(SESSION_IDLE_TIMEOUT_MS - SESSION_WARNING_LEAD_MS);
    });
    expect(screen.getByRole("alertdialog")).toBeTruthy();
    expect(screen.getByRole("alertdialog").textContent).toContain("30 minutes");

    fireEvent.keyDown(window, { key: "a" });
    expect(screen.queryByRole("alertdialog")).toBeNull();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(SESSION_IDLE_TIMEOUT_MS - SESSION_WARNING_LEAD_MS);
    });
    expect(screen.getByRole("alertdialog")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Stay signed in" }));
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(onSessionExpired).not.toHaveBeenCalled();
  });

  it("logs out a regular user after thirty idle minutes", async () => {
    render(<SessionIdleController onSessionExpired={onSessionExpired} role="USER" />);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(SESSION_IDLE_TIMEOUT_MS - 1000);
    });
    expect(onSessionExpired).not.toHaveBeenCalled();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });
    expect(onSessionExpired).toHaveBeenCalledOnce();
  });

  it("logs an admin out after only fifteen idle minutes", async () => {
    render(<SessionIdleController onSessionExpired={onSessionExpired} role="ADMIN" />);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(SESSION_ADMIN_IDLE_TIMEOUT_MS - 1000);
    });
    expect(onSessionExpired).not.toHaveBeenCalled();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });
    expect(onSessionExpired).toHaveBeenCalledOnce();
  });

  it("warns an admin two minutes before the fifteen-minute window ends", async () => {
    render(<SessionIdleController onSessionExpired={onSessionExpired} role="ADMIN" />);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(SESSION_ADMIN_IDLE_TIMEOUT_MS - SESSION_WARNING_LEAD_MS);
    });
    expect(screen.getByRole("alertdialog").textContent).toContain("15 minutes");
    expect(onSessionExpired).not.toHaveBeenCalled();
  });

  it("resets the idle warning when another tab reports activity", async () => {
    render(<SessionIdleController onSessionExpired={onSessionExpired} />);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(SESSION_IDLE_TIMEOUT_MS - SESSION_WARNING_LEAD_MS);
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
      await vi.advanceTimersByTimeAsync(SESSION_IDLE_TIMEOUT_MS - SESSION_WARNING_LEAD_MS);
    });
    expect(screen.getByRole("alertdialog")).toBeTruthy();
    expect(onSessionExpired).not.toHaveBeenCalled();
  });

  it("does not show the idle warning while the print dialog is open", async () => {
    render(<SessionIdleController onSessionExpired={onSessionExpired} />);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(SESSION_IDLE_TIMEOUT_MS - SESSION_WARNING_LEAD_MS - 5000);
    });
    fireEvent(window, new Event("beforeprint"));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(10_000);
    });
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

  it("logs out once when the server refuses to renew the session", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 401 }));
    render(<SessionIdleController onSessionExpired={onSessionExpired} />);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });
    expect(onSessionExpired).toHaveBeenCalledOnce();

    // Later activity must not trigger a second logout.
    await act(async () => {
      await vi.advanceTimersByTimeAsync(SESSION_IDLE_TIMEOUT_MS * 2);
    });
    expect(onSessionExpired).toHaveBeenCalledOnce();
  });
});

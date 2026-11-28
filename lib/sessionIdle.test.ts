import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  getSessionIdlePhase,
  recordSessionActivity,
  SESSION_ACTIVITY_STORAGE_KEY,
  SESSION_IDLE_TIMEOUT_MS,
  SESSION_RENEWAL_STORAGE_KEY,
  SESSION_WARNING_THRESHOLD_MS,
} from "./sessionIdle";

describe("session idle phase", () => {
  it("warns one minute before the five-minute idle timeout", () => {
    assert.equal(getSessionIdlePhase(0, SESSION_WARNING_THRESHOLD_MS - 1), "active");
    assert.equal(getSessionIdlePhase(0, SESSION_WARNING_THRESHOLD_MS), "warning");
    assert.equal(getSessionIdlePhase(0, SESSION_IDLE_TIMEOUT_MS - 1), "warning");
    assert.equal(getSessionIdlePhase(0, SESSION_IDLE_TIMEOUT_MS), "expired");
  });

  it("does not treat a future activity timestamp as idle", () => {
    assert.equal(getSessionIdlePhase(10_000, 9_000), "active");
  });
});

describe("recordSessionActivity", () => {
  it("writes the shared activity and renewal timestamps in a window context", { skip: typeof window === "undefined" ? "node-only suite has no window" : false }, () => {
    window.localStorage.clear();
    recordSessionActivity();
    const now = Date.now();
    assert.equal(
      Math.abs(Number(window.localStorage.getItem(SESSION_ACTIVITY_STORAGE_KEY)) - now) < 5000,
      true,
    );
    assert.equal(
      Math.abs(Number(window.localStorage.getItem(SESSION_RENEWAL_STORAGE_KEY)) - now) < 5000,
      true,
    );
  });

  it("does not throw when local storage is unavailable", () => {
    const originalSet = Storage.prototype.setItem;
    Storage.prototype.setItem = () => {
      throw new Error("blocked");
    };
    try {
      recordSessionActivity();
    } finally {
      Storage.prototype.setItem = originalSet;
    }
  });
});

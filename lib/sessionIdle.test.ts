import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  formatSessionIdleTimeout,
  getSessionIdlePhase,
  getSessionIdleTimeoutMs,
  getSessionTokenLifetimeSeconds,
  recordSessionActivity,
  SESSION_ACTIVITY_STORAGE_KEY,
  SESSION_ADMIN_IDLE_TIMEOUT_MS,
  SESSION_IDLE_TIMEOUT_MS,
  SESSION_MAX_LIFETIME_MS,
  SESSION_RENEWAL_STORAGE_KEY,
  SESSION_WARNING_LEAD_MS,
} from "./sessionIdle";

describe("session idle phase", () => {
  it("warns two minutes before the regular-user idle timeout", () => {
    const threshold = SESSION_IDLE_TIMEOUT_MS - SESSION_WARNING_LEAD_MS;
    assert.equal(getSessionIdlePhase(0, threshold - 1), "active");
    assert.equal(getSessionIdlePhase(0, threshold), "warning");
    assert.equal(getSessionIdlePhase(0, SESSION_IDLE_TIMEOUT_MS - 1), "warning");
    assert.equal(getSessionIdlePhase(0, SESSION_IDLE_TIMEOUT_MS), "expired");
  });

  it("gives admins a shorter idle window than regular users", () => {
    assert.equal(SESSION_ADMIN_IDLE_TIMEOUT_MS, 15 * 60 * 1000);
    assert.equal(SESSION_IDLE_TIMEOUT_MS, 30 * 60 * 1000);
    // 20 minutes idle: still active for a user, already expired for an admin.
    assert.equal(getSessionIdlePhase(0, 20 * 60 * 1000, { role: "USER" }), "active");
    assert.equal(getSessionIdlePhase(0, 20 * 60 * 1000, { role: "ADMIN" }), "expired");
    assert.equal(getSessionIdlePhase(0, 14 * 60 * 1000, { role: "ADMIN" }), "warning");
  });

  it("treats an unknown or missing role as a regular user", () => {
    assert.equal(getSessionIdleTimeoutMs(undefined), SESSION_IDLE_TIMEOUT_MS);
    assert.equal(getSessionIdleTimeoutMs("USER"), SESSION_IDLE_TIMEOUT_MS);
    assert.equal(getSessionIdleTimeoutMs("ADMIN"), SESSION_ADMIN_IDLE_TIMEOUT_MS);
  });

  it("expires at the 12-hour hard cap even while the user stays active", () => {
    const startedAt = 1_000_000;
    // Activity keeps the idle clock fresh, so only the cap can end this session.
    const justBefore = startedAt + SESSION_MAX_LIFETIME_MS - 1;
    const atCap = startedAt + SESSION_MAX_LIFETIME_MS + 1;
    assert.equal(getSessionIdlePhase(justBefore, justBefore, { startedAt }), "active");
    assert.equal(getSessionIdlePhase(atCap, atCap, { startedAt }), "expired");
    // Without a known start time the cap never applies.
    assert.equal(getSessionIdlePhase(atCap, atCap), "active");
  });

  it("does not treat a future activity timestamp as idle", () => {
    assert.equal(getSessionIdlePhase(10_000, 9_000), "active");
  });

  it("scales the token lifetime with the role's idle window", () => {
    assert.equal(getSessionTokenLifetimeSeconds("ADMIN"), 15 * 60);
    assert.equal(getSessionTokenLifetimeSeconds("USER"), 30 * 60);
    assert.equal(getSessionTokenLifetimeSeconds(undefined), 30 * 60);
  });

  it("formats the window for user-facing copy", () => {
    assert.equal(formatSessionIdleTimeout("ADMIN"), "15 minutes");
    assert.equal(formatSessionIdleTimeout("USER"), "30 minutes");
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

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  getSessionIdlePhase,
  SESSION_IDLE_TIMEOUT_MS,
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

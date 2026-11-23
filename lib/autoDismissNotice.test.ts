import assert from "node:assert/strict";
import { test } from "node:test";
import { AUTO_DISMISS_NOTICE_MS, scheduleAutoDismissNotice } from "./autoDismissNotice";

test("auto-dismisses a notice after three seconds", (context) => {
  context.mock.timers.enable({ apis: ["setTimeout"] });
  let dismissed = false;
  scheduleAutoDismissNotice(() => { dismissed = true; });

  context.mock.timers.tick(AUTO_DISMISS_NOTICE_MS - 1);
  assert.equal(dismissed, false);

  context.mock.timers.tick(1);
  assert.equal(dismissed, true);
});

test("cancels a pending notice timeout", (context) => {
  context.mock.timers.enable({ apis: ["setTimeout"] });
  let dismissed = false;
  const cancel = scheduleAutoDismissNotice(() => { dismissed = true; });
  cancel();

  context.mock.timers.tick(AUTO_DISMISS_NOTICE_MS);
  assert.equal(dismissed, false);
});

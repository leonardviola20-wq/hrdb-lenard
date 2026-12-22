import assert from "node:assert/strict";
import test from "node:test";
import {
  activateSssContributionCreateIntent,
  clearSssContributionCreateIntent,
  hasSssContributionCreateIntent,
  startSssContributionCreateIntent,
} from "@/components/payments/sss/contributions/sssContributionCreateIntent";

function installSessionStorage() {
  const values = new Map<string, string>();
  const storage: Pick<Storage, "getItem" | "setItem" | "removeItem"> = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => { values.set(key, String(value)); },
    removeItem: (key) => { values.delete(key); },
  };
  const previousWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: { sessionStorage: storage },
  });
  return () => {
    if (previousWindow) Object.defineProperty(globalThis, "window", previousWindow);
    else Reflect.deleteProperty(globalThis, "window");
  };
}

test("SSS create intent survives activation for refresh and clears on exit", () => {
  const restoreWindow = installSessionStorage();
  try {
    startSssContributionCreateIntent("2");
    assert.equal(hasSssContributionCreateIntent("2"), true);

    activateSssContributionCreateIntent("2");
    assert.equal(hasSssContributionCreateIntent("2"), true);
    assert.equal(hasSssContributionCreateIntent("3"), false);

    clearSssContributionCreateIntent("2");
    assert.equal(hasSssContributionCreateIntent("2"), false);
  } finally {
    clearSssContributionCreateIntent();
    restoreWindow();
  }
});

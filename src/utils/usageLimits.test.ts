import { describe, it, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { PLAN_LIMITS, currentMonthKey, hasQuota, getLocalUsage, setLocalUsage } from "./usageLimits";

// Minimal localStorage shim for the Node test environment.
const store = new Map<string, string>();
(globalThis as any).localStorage = {
  getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
  setItem: (k: string, v: string) => { store.set(k, v); },
  removeItem: (k: string) => { store.delete(k); },
};

describe("usage limits", () => {
  beforeEach(() => store.clear());

  it("plan limits are positive and ordered", () => {
    assert.ok(PLAN_LIMITS.free < PLAN_LIMITS.pro);
    assert.ok(PLAN_LIMITS.pro < PLAN_LIMITS.unlimited);
  });

  it("hasQuota is strict less-than", () => {
    assert.equal(hasQuota("free", 4), true);
    assert.equal(hasQuota("free", 5), false);
  });

  it("month key is YYYY-MM UTC", () => {
    assert.equal(currentMonthKey(new Date(Date.UTC(2026, 0, 31))), "2026-01");
    assert.equal(currentMonthKey(new Date(Date.UTC(2026, 11, 1))), "2026-12");
  });

  it("local usage round-trips and tolerates corrupt values", () => {
    assert.equal(getLocalUsage("2026-12"), 0);
    setLocalUsage(3, "2026-12");
    assert.equal(getLocalUsage("2026-12"), 3);
    store.set("cvbuilder3:usage:2026-11", "not json");
    assert.equal(getLocalUsage("2026-11"), 0);
    store.set("cvbuilder3:usage:2026-10", JSON.stringify({ month: "2026-10", count: -2 }));
    assert.equal(getLocalUsage("2026-10"), 0);
  });

  it("separate months do not share counts", () => {
    setLocalUsage(5, "2026-11");
    assert.equal(getLocalUsage("2026-12"), 0);
  });
});

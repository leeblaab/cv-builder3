/**
 * Plan quotas and local (Supabase-free) usage counting.
 *
 * Registered users keep their usage counter in the cloud `users.monthly_usage`
 * column. Guests and Supabase-unconfigured builds previously had no counting
 * path at all; this module gives them a browser-local counter so the free-tier
 * quota is enforced consistently even before the workspace moves to Supabase.
 */

export type PlanId = "free" | "pro" | "unlimited";

export const PLAN_LIMITS: Record<PlanId, number> = {
  free: 5,
  pro: 30,
  unlimited: 100,
};

export const GUEST_PLAN: PlanId = "free";

const STORAGE_PREFIX = "cvbuilder3:usage:";

function storageKey(monthKey: string): string {
  return `${STORAGE_PREFIX}${monthKey}`;
}

/** Counter resets each calendar month, matching the "monthly usage" concept. */
export function currentMonthKey(now: Date = new Date()): string {
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
}

interface UsageRecord {
  month: string;
  count: number;
}

function readRecord(monthKey: string): UsageRecord | null {
  try {
    const raw = localStorage.getItem(storageKey(monthKey));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as UsageRecord;
    if (typeof parsed?.count !== "number" || parsed.count < 0) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function getLocalUsage(monthKey: string = currentMonthKey()): number {
  return readRecord(monthKey)?.count ?? 0;
}

export function setLocalUsage(count: number, monthKey: string = currentMonthKey()): void {
  try {
    localStorage.setItem(storageKey(monthKey), JSON.stringify({ month: monthKey, count }));
  } catch {
    // Storage failures never block the UI; the in-memory state still counts.
  }
}

/** True when a plan still has quota for one more action. */
export function hasQuota(plan: PlanId, used: number): boolean {
  return used < PLAN_LIMITS[plan];
}

import assert from "node:assert/strict";
import test from "node:test";

import { HourlyJobName, jobsDueAt } from "./hourly-jobs-schedule";

const HOUR_MS = 60 * 60 * 1000;

/** İstanbul saatini (UTC+3) UTC anına çevirir. */
function istanbul(year: number, month: number, day: number, hour: number): Date {
  return new Date(Date.UTC(year, month - 1, day, hour - 3));
}

/** 2027 boyunca her saat başı çalıştırıldığında her işin kaç kez döndüğü. */
function countRunsIn2027(): Map<HourlyJobName, number> {
  const counts = new Map<HourlyJobName, number>();
  const end = istanbul(2028, 1, 1, 0).getTime();
  for (let slot = istanbul(2027, 1, 1, 0).getTime(); slot < end; slot += HOUR_MS) {
    for (const name of jobsDueAt(new Date(slot))) counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  return counts;
}

test("over a full year every job runs exactly as often as its old cron", () => {
  assert.deepEqual(Object.fromEntries(countRunsIn2027()), {
    refreshRemoteConfigCache: 365 * 12,
    weeklySubscriberSummary: 365 * 24,
    badgeCheck: 365,
    weeklyGymReport: 52,
    monthlyGymReport: 12,
    feedbackReminderCheck: 365,
    monthlyFeedbackSummary: 365,
    recurringExpenseCheck: 365,
    trialExpiryCheck: 365,
    subscriptionRenewalCheck: 365,
  });
});

test("weekly and monthly reports both run at 06:00 when the 1st is a Monday", () => {
  const due = jobsDueAt(istanbul(2027, 2, 1, 6));
  assert.ok(due.includes("weeklyGymReport"));
  assert.ok(due.includes("monthlyGymReport"));
  assert.ok(due.includes("badgeCheck"));
});

test("weekly report runs on Monday 06:00 only", () => {
  assert.ok(jobsDueAt(istanbul(2027, 1, 4, 6)).includes("weeklyGymReport"));
  assert.ok(!jobsDueAt(istanbul(2027, 1, 4, 5)).includes("weeklyGymReport"));
  assert.ok(!jobsDueAt(istanbul(2027, 1, 5, 6)).includes("weeklyGymReport"));
});

test("month boundary follows the Istanbul calendar day, not UTC", () => {
  // İstanbul'da 1 Ocak 00:00, UTC'de hâlâ 31 Aralık.
  assert.deepEqual(jobsDueAt(istanbul(2027, 1, 1, 0)), ["refreshRemoteConfigCache", "weeklySubscriberSummary"]);
});

test("a late start inside the hour still maps to the same jobs", () => {
  const late = new Date(istanbul(2027, 1, 4, 10).getTime() + 7 * 60 * 1000);
  assert.deepEqual(jobsDueAt(late), jobsDueAt(istanbul(2027, 1, 4, 10)));
});

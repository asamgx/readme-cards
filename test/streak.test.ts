import assert from "node:assert/strict";
import { test } from "node:test";
import { range, short } from "../src/format.ts";
import { calculateStreak } from "../src/streak.ts";

const TODAY = "2026-12-29";
const days = (entries: Record<string, number>) => Object.entries(entries).map(([date, count]) => ({ date, count }));

test("counts a run that ends today", () => {
  const s = calculateStreak(days({ "2026-12-26": 0, "2026-12-27": 2, "2026-12-28": 1, "2026-12-29": 4 }), TODAY);
  assert.deepEqual(s.current, { length: 3, start: "2026-12-27", end: "2026-12-29" });
  assert.deepEqual(s.longest, s.current);
  assert.equal(s.total, 7);
  assert.equal(s.first, "2026-12-27");
});

test("an empty today does not end the streak", () => {
  assert.equal(calculateStreak(days({ "2026-12-27": 1, "2026-12-28": 1, "2026-12-29": 0 }), TODAY).current.length, 2);
});

test("an empty yesterday and today ends it", () => {
  const s = calculateStreak(days({ "2026-12-26": 1, "2026-12-27": 1, "2026-12-28": 0, "2026-12-29": 0 }), TODAY);
  assert.equal(s.current.length, 0);
  assert.equal(s.longest.length, 2);
});

test("runs cross a new year, a leap day and unsorted input", () => {
  const s = calculateStreak(days({ "2026-01-01": 1, "2025-12-31": 1, "2024-02-28": 1, "2024-03-01": 1, "2024-02-29": 1 }), TODAY);
  assert.deepEqual(s.longest, { length: 3, start: "2024-02-28", end: "2024-03-01" });
});

test("the earlier of two equal runs is the longest", () => {
  assert.equal(calculateStreak(days({ "2026-01-01": 1, "2026-01-03": 1 }), TODAY).longest.start, "2026-01-01");
});

test("tomorrow counts when it is not empty, and later days never do", () => {
  const s = calculateStreak(days({ "2026-12-29": 1, "2026-12-30": 1, "2026-12-31": 5 }), TODAY);
  assert.equal(s.current.length, 2);
  assert.equal(s.total, 2);
});

test("the same day from two years' calendars counts once", () => {
  const twice = [{ date: "2026-12-29", count: 3 }, { date: "2026-12-29", count: 3 }];
  assert.equal(calculateStreak(twice, TODAY).total, 3);
});

test("no contributions at all", () => {
  const s = calculateStreak([], TODAY);
  assert.deepEqual([s.total, s.first, s.current.length, s.longest.length], [0, "", 0, 0]);
});

test("short numbers and date ranges", () => {
  assert.deepEqual([0, 999, 1000, 3943, 7049, 123_456, 999_960].map(short), ["0", "999", "1K", "3.9K", "7K", "123K", "1M"]);
  assert.equal(range({ length: 9, start: "2026-12-21", end: TODAY }, TODAY), "Dec 21 – Dec 29");
  assert.equal(range({ length: 1, start: TODAY, end: TODAY }, TODAY), "Dec 29");
  assert.equal(range({ length: 19, start: "2025-05-18", end: "2025-06-05" }, TODAY), "May 18 – Jun 5, 2025");
  assert.equal(range({ length: 3, start: "2025-12-31", end: "2026-01-02" }, TODAY), "Dec 31, 2025 – Jan 2, 2026");
});

import type { Run, Streak } from "./types.ts";

export type Day = { date: string; count: number };

const nextDay = (iso: string) => new Date(Date.parse(iso + "T00:00:00Z") + 86_400_000).toISOString().slice(0, 10);

/**
 * Works out streaks from daily counts.
 *
 * `today` is the date in UTC. A day with no contributions yet does not end the
 * streak until it is over. Someone ahead of UTC can already have contributions
 * dated tomorrow, so that day counts too when it is not empty.
 */
export function calculateStreak(days: Day[], today: string): Streak {
  const tomorrow = nextDay(today);
  const counts = new Map(days.map((d) => [d.date, d.count]));
  const active = [...counts].filter(([date, count]) => count > 0 && date <= tomorrow).map(([date]) => date).sort();

  let longest: Run = { length: 0, start: "", end: "" };
  let run: Run = longest;
  let total = 0;
  for (const date of active) {
    total += counts.get(date)!;
    run = run.length && nextDay(run.end) === date ? { length: run.length + 1, start: run.start, end: date } : { length: 1, start: date, end: date };
    if (run.length > longest.length) longest = run;
  }

  const alive = run.length > 0 && nextDay(run.end) >= today;
  return { today, total, first: active[0] ?? "", current: alive ? run : { length: 0, start: "", end: "" }, longest };
}

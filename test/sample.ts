import type { Activity, Language, Repo, Stats, Streak, Year } from "../src/types.ts";

export const stats: Stats = { name: "Andrew Sameh", commits: 3943, prs: 584, stars: 101, issues: 0 };
export const streak: Streak = {
  today: "2026-12-29", total: 7000, first: "2023-03-12",
  current: { length: 9, start: "2026-12-21", end: "2026-12-29" },
  longest: { length: 19, start: "2025-05-18", end: "2025-06-05" },
};
export const langs: Language[] = ([["TypeScript", 44.38, "#3178c6"], ["Go", 20.93, "#00ADD8"], ["Python", 15.63, "#3572A5"], ["Svelte", 11.59, "#ff3e00"], ["JavaScript", 4.49, "#f1e05a"], ["Rust", 1.4, "#dea584"], ["Shell", 1.21, "#89e051"], ["Lua", 0.37, "#000080"]] as const)
  .map(([name, percent, color]) => ({ name, percent, color }));
export const repo: Repo = { name: "echo-engine", description: "An HTTP Service written in Go using Echo, SQLC, Pgx, Goose", language: { name: "Go", color: "#00ADD8" }, stars: 1 };

export const year: Year = {
  year: 2026,
  now: { contributions: 4188, commits: 3177, prs: 567, days: 241 },
  before: { contributions: 2105, commits: 279, prs: 4, days: 265 },
};

const totals = [55, 52, 46, 11, 21, 9, 9, 22, 23, 18, 14, 14, 16, 17, 15, 2, 15, 9, 12, 24, 1, 1, 5, 9, 12, 5, 10, 6, 10, 1, 1, 21, 24, 19, 16, 27, 21, 22, 106, 97, 160, 127, 108, 175, 223, 118, 381, 321, 492, 331, 417, 473, 70];
const share = [0.02, 0.2, 0.24, 0.18, 0.2, 0.12, 0.04];
/** 53 weeks from Sunday 28 December 2025. The last one stops on a Tuesday. */
export const activity: Activity = {
  total: totals.reduce((a, b) => a + b),
  weeks: totals.map((total, w) => share.slice(0, w === 52 ? 3 : 7).map((part, d) => {
    const count = Math.round(total * part);
    return { date: new Date(Date.UTC(2025, 11, 28 + w * 7 + d)).toISOString().slice(0, 10), count, level: count ? Math.min(4, 1 + Math.floor(count / 25)) : 0 };
  })),
};

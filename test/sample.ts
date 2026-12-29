import type { Language, Repo, Stats, Streak } from "../src/types.ts";

export const stats: Stats = { name: "Andrew Sameh", commits: 3943, prs: 584, stars: 101, issues: 0 };
export const streak: Streak = {
  today: "2026-12-29", total: 7000, first: "2023-03-12",
  current: { length: 9, start: "2026-12-21", end: "2026-12-29" },
  longest: { length: 19, start: "2025-05-18", end: "2025-06-05" },
};
export const langs: Language[] = ([["TypeScript", 44.38, "#3178c6"], ["Go", 20.93, "#00ADD8"], ["Python", 15.63, "#3572A5"], ["Svelte", 11.59, "#ff3e00"], ["JavaScript", 4.49, "#f1e05a"], ["Rust", 1.4, "#dea584"], ["Shell", 1.21, "#89e051"], ["Lua", 0.37, "#000080"]] as const)
  .map(([name, percent, color]) => ({ name, percent, color }));
export const repo: Repo = { name: "echo-engine", description: "An HTTP Service written in Go using Echo, SQLC, Pgx, Goose", language: { name: "Go", color: "#00ADD8" }, stars: 1 };

import type { Mode, Theme } from "./themes.ts";

export type StatKey = "commits" | "prs" | "stars" | "issues";
export type Stats = { name: string } & Record<StatKey, number>;
export type Language = { name: string; percent: number; color: string };
export type Run = { length: number; start: string; end: string };
export type Streak = { today: string; total: number; first: string; current: Run; longest: Run };
export type StreakKey = "current" | "total" | "longest";
/** The last year, week by week. `level` is GitHub's own shade, from 0 (empty) to 4. */
export type Activity = { total: number; weeks: { date: string; count: number; level: number }[][] };
export type YearKey = "contributions" | "commits" | "prs" | "days";
/** This year so far, and last year up to the same day. */
export type Year = { year: number; now: Record<YearKey, number>; before: Record<YearKey, number> };
export type Repo = { name: string; description: string; language?: { name: string; color: string }; stars: number };

/** What a design needs to know besides the numbers. */
export type Look = {
  width: number;
  mode: Mode;
  theme: Theme;
  /** Undefined: use the design's own heading, if it has one. Empty: no heading. */
  title?: string;
  icons: boolean;
  /** Undefined: let the design choose between 3,943 and 3.9K. */
  short?: boolean;
};

export type Design = {
  stats(data: Stats, show: StatKey[], look: Look): string;
  /** `days` is set when only repos pushed to in that many days were counted. */
  langs(data: Language[], look: Look, days?: number): string;
  streak(data: Streak, show: StreakKey[], look: Look): string;
  pin(data: Repo, look: Look): string;
  activity(data: Activity, look: Look): string;
  year(data: Year, show: YearKey[], look: Look): string;
};

/** A problem the person using the URL can fix. The message is shown on the card. */
export class CardError extends Error {}

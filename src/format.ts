import type { Run } from "./types.ts";

export function short(n: number): string {
  if (n < 1000) return String(n);
  const [value, unit] = n < 999_950 ? [n / 1000, "K"] : [n / 1_000_000, "M"];
  return (value >= 100 ? value.toFixed(0) : value.toFixed(1)).replace(/\.0$/, "") + unit;
}

export const full = (n: number) => n.toLocaleString("en-US");
export const plural = (n: number, one: string, many = one + "s") => (n === 1 ? one : many);

export function day(iso: string, year = true): string {
  return new Date(iso + "T00:00:00Z").toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC", ...(year && { year: "numeric" }) });
}

/** "Dec 21 – Dec 29", with years only where they are needed. */
export function range(run: Run, today: string): string {
  if (!run.length) return "";
  const [a, b, now] = [run.start, run.end, today].map((d) => d.slice(0, 4));
  const end = day(run.end, b !== now || a !== b);
  return run.start === run.end ? end : `${day(run.start, a !== b)} – ${end}`;
}

/** Joins the parts that are not empty. */
export const list = (...parts: string[]) => parts.filter(Boolean).join(", ");

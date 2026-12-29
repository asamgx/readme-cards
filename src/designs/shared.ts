import { box, dot, icon, visible, type Pen } from "../draw.ts";
import { day, full, list, plural, range, short } from "../format.ts";
import type { Language, Look, Repo, StatKey, Stats, Streak, StreakKey } from "../types.ts";

export const number = (n: number, look: Look, shortByDefault = false) => ((look.short ?? shortByDefault) ? short(n) : full(n));

export const statLabel = (key: StatKey, n: number) =>
  ({ commits: plural(n, "commit"), prs: plural(n, "pull request"), stars: plural(n, "star"), issues: plural(n, "issue") })[key];

export type StreakItem = { key: StreakKey; value: number; dates: string };
export function streakItems(d: Streak, show: StreakKey[]): StreakItem[] {
  const all: Record<StreakKey, StreakItem> = {
    current: { key: "current", value: d.current.length, dates: range(d.current, d.today) },
    total: { key: "total", value: d.total, dates: d.first && "since " + day(d.first) },
    longest: { key: "longest", value: d.longest.length, dates: range(d.longest, d.today) },
  };
  return show.map((key) => all[key]);
}

/** Descriptions for screen readers. */
export const describe = {
  stats: (d: Stats, show: StatKey[]) => `${d.name}'s GitHub stats: ${show.map((k) => `${full(d[k])} ${statLabel(k, d[k])}`).join(", ")}`,
  langs: (d: Language[]) => `Most used languages: ${d.map((l) => `${l.name} ${l.percent.toFixed(1)}%`).join(", ")}`,
  streak: (d: Streak, show: StreakKey[]) =>
    streakItems(d, show)
      .map(({ key, value, dates }) => list(key === "total" ? `${full(value)} ${plural(value, "contribution")}` : `${key} streak ${value} ${plural(value, "day")}`, dates))
      .join("; "),
  pin: (d: Repo) => [d.name, d.description].filter(Boolean).join(": "),
};

/** Languages in two columns, each with a color key and a percentage. */
export function legend(pen: Pen, langs: Language[], look: Look, o: { x: number; y: number; step: number; size: number; mark: "dot" | "square" | "underline"; gap: number }): string {
  const rows = Math.ceil(langs.length / 2);
  const col = (look.width - o.x * 2 - o.gap) / 2;
  const indent = o.mark === "underline" ? 0 : 18;
  return langs
    .map((l, i) => {
      const x = o.x + Math.floor(i / rows) * (col + o.gap);
      const y = o.y + (i % rows) * o.step;
      const color = visible(l.color, look.mode);
      const key = o.mark === "dot" ? dot(x + 5, y - 4, color) : o.mark === "square" ? box(x, y - 10, 10, 10, color, 2) : box(x, y + 5, 14, 2, color);
      return key + pen.text(x + indent, y, l.name, { size: o.size, fill: look.theme.text, max: col - indent - 48 }) + pen.text(x + col, y, l.percent.toFixed(1) + "%", { size: o.size, fill: look.theme.soft, anchor: "end" });
    })
    .join("");
}

/** The last line of a repo card: language, then stars. */
export function repoFacts(pen: Pen, d: Repo, look: Look, x: number, y: number, o: { size: number; fill: string; icon: string; mark: "dot" | "square" | "none" }): string {
  let out = "";
  if (d.language) {
    const color = visible(d.language.color, look.mode);
    if (o.mark === "dot") out += dot(x + 5, y - 4.5, color);
    if (o.mark === "square") out += box(x, y - 10, 10, 10, color, 2);
    if (o.mark !== "none") x += 18;
    out += pen.text(x, y, d.language.name, { size: o.size, fill: o.fill });
    x += pen.measure(d.language.name, o.size) + 14;
  }
  if (look.icons) {
    out += icon("stars", x, y - 11.5, o.icon, 14);
    x += 19;
  }
  return out + pen.text(x, y, look.icons ? short(d.stars) : `${short(d.stars)} ${plural(d.stars, "star")}`, { size: o.size, fill: o.fill });
}

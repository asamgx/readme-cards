import { bar, box, flame, icon, move, Pen } from "../draw.ts";
import { plural } from "../format.ts";
import type { Design, Look, StatKey, StreakKey, YearKey } from "../types.ts";
import { describe, legend, months, number, repoFacts, streakItems, weekTotals } from "./shared.ts";

const pen = new Pen("system");
const labels: Record<StatKey, string> = { commits: "Commits", prs: "Pull requests", stars: "Stars", issues: "Issues" };
const streakLabels: Record<StreakKey, string> = { total: "Contributions", current: "Current streak", longest: "Longest streak" };

const yearLabels: Record<YearKey, string> = { contributions: "Contributions", commits: "Commits", prs: "Pull requests", days: "Active days" };

/** `height` and `body` leave 30px for a heading, which is taken back when there is none. */
function card(look: Look, height: number, label: string, title: string, body: string): string {
  const top = title ? 0 : -30;
  return pen.svg(look.width, height + top, label, box(0, 0, look.width, height + top, look.theme.bg, 6)
    + (title && pen.text(24, 37, title, { size: 17, bold: true, fill: look.theme.title, max: look.width - 48 })) + move(top, body));
}

export const tidy: Design = {
  stats(d, show, look) {
    const c = look.theme;
    const rows = show.map((key, i) => {
      const y = 72 + i * 31;
      return (look.icons ? icon(key, 24, y - 13, c.icon) : "")
        + pen.text(look.icons ? 52 : 24, y, labels[key], { size: 14, fill: c.text })
        + pen.text(look.width - 24, y, number(d[key], look), { size: 15, bold: true, fill: c.text, anchor: "end" });
    });
    return card(look, 71 + show.length * 31, describe.stats(d, show), look.title ?? "GitHub stats", rows.join(""));
  },

  langs(d, look, days) {
    const w = look.width - 48;
    const body = `<clipPath id="c">${box(24, 55, w, 9, "#000", 4.5)}</clipPath><g clip-path="url(#c)">${bar(d, 24, 55, w, 9, 0, 0, look.mode)}</g>`
      + legend(pen, d, look, { x: 24, y: 92, step: 25, size: 12.5, mark: "dot", gap: 16 });
    return card(look, 95 + Math.ceil(d.length / 2) * 25, describe.langs(d, days), look.title ?? (days ? "Recent languages" : "Most used languages"), body);
  },

  streak(d, show, look) {
    const c = look.theme;
    const order = (["total", "current", "longest"] as const).filter((k) => show.includes(k));
    const col = look.width / order.length;
    const body = streakItems(d, order).map(({ key, value, dates }, i) => {
      const x = col * (i + 0.5);
      const mid = { anchor: "middle", max: col - 20 } as const;
      const ring = key === "current";
      const y = ring ? 171 : 150;
      const mark = !ring ? "" : `<circle cx="${x}" cy="104" r="38" fill="none" stroke="${c.icon}" stroke-width="5"/>`
        + (look.icons ? box(x - 13.5, 54, 27, 22, c.bg) + flame(x, 50, c.icon) : "");
      return (i ? `<path d="M${col * i} 64V191" stroke="${c.line}"/>` : "") + mark
        + pen.text(x, ring ? 115 : 118, number(value, look, true), { size: 30, bold: true, fill: c.text, anchor: "middle", max: ring ? 62 : col - 20 })
        + pen.text(x, y, streakLabels[key], { size: 14, bold: true, fill: c.title, ...mid })
        + pen.text(x, y + (ring ? 22 : 23), dates.replace(/^s/, "S"), { size: 12, fill: c.soft, ...mid });
    });
    return card(look, 225, describe.streak(d, show), look.title ?? "", body.join(""));
  },

  pin(d, look) {
    const c = look.theme;
    const x = look.icons ? 50 : 24;
    const body = box(0, 0, look.width, 120, c.bg, 6) + (look.icons ? icon("repo", 24, 22, c.icon) : "")
      + pen.text(x, 36, look.title || d.name, { size: 17, bold: true, fill: c.title, max: look.width - x - 24 })
      + pen.wrap(d.description, 12.5, look.width - 48, 2).map((l, i) => pen.text(24, 60 + i * 18, l, { size: 12.5, fill: c.text })).join("")
      + repoFacts(pen, d, look, 24, 103, { size: 12, fill: c.soft, icon: c.icon, mark: "dot" });
    return pen.svg(look.width, 120, describe.pin(d), body);
  },

  activity(d, look) {
    const c = look.theme;
    const totals = weekTotals(d);
    const top = Math.max(1, ...totals);
    const step = (look.width - 48) / Math.max(1, totals.length - 1);
    const points = totals.map((n, i) => `${(24 + i * step).toFixed(1)} ${(166 - (n / top) * 78).toFixed(1)}`).join("L");
    const body = pen.text(24, 66, `${number(d.total, look)} ${plural(d.total, "contribution")}, up to ${number(top, look)} in a week`, { size: 14, fill: c.text, max: look.width - 48 })
      + `<path d="M24 166.5H${look.width - 24}" stroke="${c.line}"/><path d="M24 166L${points}L${look.width - 24} 166Z" fill="${c.icon}" fill-opacity="0.18"/><path d="M${points}" fill="none" stroke="${c.icon}" stroke-width="2" stroke-linejoin="round"/>`
      + months(pen, d, 24, 186, (look.width - 48) / d.weeks.length, c.soft);
    return card(look, 202, describe.activity(d), look.title ?? "Last year", body);
  },

  year(d, show, look) {
    const c = look.theme;
    const right = look.width - 24;
    const middle = right - 104;
    const head = { size: 11, fill: c.soft, anchor: "end" } as const;
    const rows = show.map((key, i) => {
      const y = 94 + i * 31;
      const x = look.icons ? 52 : 24;
      return (look.icons ? icon(key, 24, y - 13, c.icon) : "")
        + pen.text(x, y, yearLabels[key], { size: 14, fill: c.text, max: middle - 60 - x })
        + pen.text(middle, y, number(d.now[key], look), { size: 15, bold: true, fill: c.text, anchor: "end", max: 80 })
        + pen.text(right, y, number(d.before[key], look), { size: 14, fill: c.soft, anchor: "end", max: 80 });
    });
    const body = pen.text(middle, 66, d.year, head) + pen.text(right, 66, `same days ${d.year - 1}`, { ...head, max: 96 }) + rows.join("");
    return card(look, 93 + show.length * 31, describe.year(d, show), look.title ?? `${d.year} so far`, body);
  },
};

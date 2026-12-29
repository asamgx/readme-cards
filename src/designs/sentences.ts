import { bar, box, escape, move, Pen } from "../draw.ts";
import { day, plural, range } from "../format.ts";
import type { Design, Look } from "../types.ts";
import { describe, legend, number, repoFacts, statLabel, versus, weekBars, weekTotals, yearLabel } from "./shared.ts";

const pen = new Pen("system");

/** The largest size, up to `size`, at which the text fits the card. */
function fit(s: string, look: Look, size = 25): number {
  const wide = s.split("**").reduce((n, p, i) => n + pen.measure(p, size, i % 2 === 1), 0);
  return Math.min(size, size * ((look.width - 16) / wide));
}

/** Text with **bold** parts, shrunk to fit the card. */
function line(y: number, s: string, look: Look, size = 25): string {
  const parts = s.split("**");
  size = fit(s, look, size);
  const spans = parts.map((p, i) => (i % 2 ? `<tspan font-weight="600" fill="${look.theme.text}">${escape(p)}</tspan>` : escape(p)));
  return `<text x="8" y="${y}" font-size="${size.toFixed(1)}" letter-spacing="${size > 18 ? -0.3 : 0}" fill="${look.theme.soft}">${spans.join("")}</text>`;
}

function page(look: Look, height: number, label: string, body: string): string {
  const top = look.title ? 26 : 0;
  return pen.svg(look.width, height + top, label, (look.theme.bg === "none" ? "" : box(0, 0, look.width, height + top, look.theme.bg, 6))
    + (look.title ? pen.text(8, 25, look.title, { size: 15, bold: true, fill: look.theme.title, max: look.width - 16 }) : "") + move(top, body));
}

const safe = (s: string) => s.replaceAll("*", "∗");

export const sentences: Design = {
  stats(d, show, look) {
    const after = { commits: " so far", prs: "", stars: " picked up", issues: " opened" };
    const rows = show.map((key, i) => {
      const last = i === show.length - 1;
      return `${last && i ? "and " : ""}**${number(d[key], look)} ${statLabel(key, d[key])}**${after[key]}${last ? "." : ","}`;
    });
    return page(look, 51 + rows.length * 36, describe.stats(d, show), rows.map((s, i) => line(48 + i * 36, s, look)).join(""));
  },

  langs(d, look, days) {
    const [a, b] = d.map((l) => safe(l.name));
    const body = line(48, (days ? "Lately, " : "") + (b ? `${days ? "mostly" : "Mostly"} **${a}** and **${b}**.` : `${days ? "all" : "All"} **${a}**.`), look)
      + bar(d, 8, 68, look.width - 16, 6, 2, 1, look.mode)
      + legend(pen, d, look, { x: 8, y: 102, step: 24, size: 14, mark: "underline", gap: 20 });
    return page(look, 99 + Math.ceil(d.length / 2) * 24, describe.langs(d, days), body);
  },

  streak(d, show, look) {
    const { current, longest, today } = d;
    const big: string[] = [];
    const small: string[] = [];
    if (show.includes("current")) big.push(current.length
      ? `**${current.length} ${plural(current.length, "day")} in a row**, since ${day(current.start, current.start.slice(0, 4) !== today.slice(0, 4))}.`
      : "No streak right now.");
    if (show.includes("longest") && longest.length) {
      big.push(`The record is **${longest.length} ${plural(longest.length, "day")}**.`);
      small.push(`Record set ${range(longest, today)}.`);
    }
    if (show.includes("total")) {
      const words = `${number(d.total, look, true)} ${plural(d.total, "contribution")}`;
      const since = d.first && ` since ${day(d.first)}`;
      if (big.length) small.unshift(`${words}${since}.`);
      else big.push(`**${words}**${since}.`);
    }
    const body = big.map((s, i) => line(40 + i * 36, s, look)).join("") + (small.length ? line(36 + big.length * 36, small.join(" "), look, 14) : "");
    return page(look, 22 + big.length * 36 + (small.length ? 36 : 0), describe.streak(d, show), body);
  },

  pin(d, look) {
    const c = look.theme;
    const body = line(34, `**${safe(look.title || d.name)}**`, look)
      + pen.wrap(d.description, 14, look.width - 16, 2).map((l, i) => pen.text(8, 60 + i * 19, l, { size: 14, fill: c.soft })).join("")
      + repoFacts(pen, d, look, 8, 103, { size: 14, fill: c.text, icon: c.icon, mark: "dot" });
    return page({ ...look, title: "" }, 112, describe.pin(d), body);
  },

  activity(d, look) {
    const body = line(40, `**${number(d.total, look)} ${plural(d.total, "contribution")}** in the last year.`, look)
      + line(76, `The busiest week had **${number(Math.max(0, ...weekTotals(d)), look)}**.`, look)
      + weekBars(d, 8, 142, look.width - 16, 46, look.theme.icon);
    return page(look, 150, describe.activity(d), body);
  },

  year(d, show, look) {
    const rows = show.map((key, i) => {
      const last = i === show.length - 1;
      return `${last && i ? "and " : ""}**${number(d.now[key], look)} ${yearLabel(key, d.now[key])}**${i ? "" : ` in ${d.year}`}, ${versus(d, key, look)}${last ? "." : ","}`;
    });
    const size = Math.min(...rows.map((s) => fit(s, look)));
    return page(look, 51 + rows.length * 36, describe.year(d, show), rows.map((s, i) => line(48 + i * 36, s, look, size)).join(""));
  },
};

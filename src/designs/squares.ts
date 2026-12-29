import { box, icon, move, Pen, visible, type IconName } from "../draw.ts";
import { list, plural, short } from "../format.ts";
import type { Design, Language, Look } from "../types.ts";
import { describe, legend, months, number, repoFacts, statLabel, streakItems, versus, yearLabel } from "./shared.ts";

const pen = new Pen("system");
const STEP = 13;

// Letters on a 5 by 7 grid: two hex digits per row, one bit per square.
const glyphs: Record<string, string> = {
  0: "0e11131519110e", 1: "040c040404040e", 2: "0e11010204081f", 3: "1f02040201110e", 4: "02060a121f0202",
  5: "1f101e0101110e", 6: "0608101e11110e", 7: "1f010204080808", 8: "0e11110e11110e", 9: "0e11110f01020c",
  D: "1c12111111121c", A: "0e11111f111111", Y: "1111110a040404", S: "0f10100e01011e",
  K: "11121418141211", M: "111b1511111111", ".": "0000000000000c",
};
const lengthOf = (s: string) => 1 + [...s].reduce((n, c) => n + (glyphs[c] ? 6 : 2), 0);

const columns = (width: number) => Math.floor((width - 39) / STEP);
const margin = (width: number) => (width - columns(width) * STEP + 3) / 2;

/** Writes the first text that fits on a contribution graph as wide as the card. */
function graph(texts: string[], look: Look): string {
  const cols = columns(look.width);
  const text = texts.find((s) => lengthOf(s) <= cols) ?? texts.at(-1)!;
  const lit = new Set<string>();
  let at = 1;
  for (const c of text) {
    const g = glyphs[c];
    if (g) for (let row = 0; row < 7; row++) for (let bit = 0; bit < 5; bit++) if ((parseInt(g.slice(row * 2, row * 2 + 2), 16) >> (4 - bit)) & 1) lit.add(`${at + bit},${row}`);
    at += g ? 6 : 2;
  }
  let out = "";
  for (let x = 0; x < cols; x++) for (let y = 0; y < 7; y++) out += box(margin(look.width) + x * STEP, 20 + y * STEP, 10, 10, lit.has(`${x},${y}`) ? look.theme.icon : look.theme.empty!, 2);
  return out;
}

function card(look: Look, height: number, label: string, body: string): string {
  const top = look.title ? 28 : 0;
  const { bg, line, title } = look.theme;
  return pen.svg(look.width, height + top, label, box(0.5, 0.5, look.width - 1, height + top - 1, bg, 6, `stroke="${line}"`)
    + (look.title ? pen.text(margin(look.width), 31, look.title, { size: 15, bold: true, fill: title, max: look.width - 44 }) : "") + move(top, body));
}

type Fact = { value: string; label: string; key?: IconName; note?: string };
function facts(items: Fact[], look: Look): string {
  const left = margin(look.width);
  const room = look.width - left * 2;
  const starts = items.length === 3 ? [0, 0.394, 0.713] : [0, 0.56];
  return items.map((f, i) => {
    const mark = look.icons && f.key;
    const x = left + room * starts[i]! + (mark ? 23 : 0);
    const max = left + room * (starts[i + 1] ?? 1) - x - (i < items.length - 1 ? 8 : 0);
    // A card with notes has longer words, so they start under the icon.
    const start = f.note && mark ? x - 23 : x;
    const small = { size: 13, fill: look.theme.soft, max: Math.max(max + x - start, 30) };
    return (mark ? icon(f.key!, x - 23, 147, look.theme.soft) : "")
      + pen.text(x, 160, f.value, { size: 15, bold: true, fill: look.theme.text, max })
      + pen.text(start, 179, f.label, small)
      + (f.note ? pen.text(start, 197, f.note, small) : "");
  }).join("");
}

/** Shares out `count` squares so that they add up exactly. */
export function shareOut(langs: Language[], count: number): number[] {
  const exact = langs.map((l) => (l.percent / 100) * count);
  const cells = exact.map(Math.floor);
  const left = count - cells.reduce((a, b) => a + b, 0);
  exact.map((v, i) => [v % 1, i] as const).sort((a, b) => b[0] - a[0]).slice(0, left).forEach(([, i]) => cells[i]!++);
  return cells;
}

export const squares: Design = {
  stats(d, show, look) {
    const [hero, ...rest] = show;
    const n = d[hero!];
    const body = graph(look.short ? [short(n)] : [String(n), short(n)], look)
      + pen.text(margin(look.width), 135, statLabel(hero!, n) + (hero === "commits" ? ", all time" : ""), { size: 13, fill: look.theme.soft })
      + facts(rest.map((key) => ({ key, value: number(d[key], look), label: statLabel(key, d[key]) })), look);
    return card(look, rest.length ? 195 : 152, describe.stats(d, show), body);
  },

  langs(d, look, days) {
    const cols = columns(look.width);
    const cells = shareOut(d, cols * 5).flatMap((n, i) => Array<string>(n).fill(visible(d[i]!.color, look.mode)));
    const left = margin(look.width);
    const body = cells.map((fill, i) => box(left + Math.floor(i / 5) * STEP, 20 + (i % 5) * STEP, 10, 10, fill, 2)).join("")
      + legend(pen, d, look, { x: left, y: 110, step: 22, size: 13, mark: "square", gap: 16 });
    return card(look, 107 + Math.ceil(d.length / 2) * 22, describe.langs(d, days), body);
  },

  streak(d, show, look) {
    const [hero, ...rest] = streakItems(d, show);
    const { key, value, dates } = hero!;
    const days = `${value} ${value === 1 ? "DAY" : "DAYS"}`;
    const body = graph(key === "total" ? [short(value)] : [days, String(value)], look)
      + pen.text(margin(look.width), 135, key === "total" ? `contributions ${dates}` : list(`${key} streak`, dates), { size: 13, fill: look.theme.soft })
      + facts(rest.map((r) => r.key === "total"
        ? { value: number(r.value, look, true), label: `${plural(r.value, "contribution")} ${r.dates}` }
        : { value: `${r.value} ${plural(r.value, "day")}`, label: list(r.key, r.dates) }), look);
    return card(look, rest.length ? 195 : 152, describe.streak(d, show), body);
  },

  pin(d, look) {
    const c = look.theme;
    const x = look.icons ? 44 : 20;
    const body = box(0.5, 0.5, look.width - 1, 119, c.bg, 6, `stroke="${c.line}"`) + (look.icons ? icon("repo", 20, 21, c.soft) : "")
      + pen.text(x, 34, look.title || d.name, { size: 15, bold: true, fill: c.title, max: look.width - x - 20 })
      + pen.wrap(d.description, 13, look.width - 40, 2).map((l, i) => pen.text(20, 58 + i * 18, l, { size: 13, fill: c.soft })).join("")
      + repoFacts(pen, d, look, 20, 102, { size: 13, fill: c.text, icon: c.soft, mark: "square" });
    return pen.svg(look.width, 120, describe.pin(d), body);
  },

  activity(d, look) {
    const c = look.theme;
    const step = (look.width - 40) / (d.weeks.length - 0.23);
    const size = step * 0.77;
    const shade = [0, 0.3, 0.52, 0.76, 1];
    const square = (x: number, y: number, level: number, s = size) => box(x, y, s, s, c.empty!, 2) + (level ? box(x, y, s, s, c.icon, 2, `fill-opacity="${shade[level]}"`) : "");
    // The first week can start midweek, so each square is placed by its own weekday.
    const grid = d.weeks.map((w, i) => w.map((day) => square(20 + i * step, 36 + new Date(day.date + "T00:00:00Z").getUTCDay() * step, day.level)).join("")).join("");
    const y = 36 + 7 * step + 16;
    const right = look.width - 20;
    const key = pen.text(right, y, "More", { size: 12, fill: c.soft, anchor: "end" })
      + shade.map((_, i) => square(right - 104 + i * 14, y - 9.5, i, 10)).join("")
      + pen.text(right - 110, y, "Less", { size: 12, fill: c.soft, anchor: "end" });
    const words = pen.text(20, y, `${number(d.total, look)} ${plural(d.total, "contribution")} in the last year`, { size: 13, fill: c.text, max: look.width - 190 });
    return card(look, y + 18, describe.activity(d), months(pen, d, 20, 26, step, c.soft) + grid + words + key);
  },

  year(d, show, look) {
    const [hero, ...rest] = show;
    const n = d.now[hero!];
    const body = graph(look.short ? [short(n)] : [String(n), short(n)], look)
      + pen.text(margin(look.width), 135, `${yearLabel(hero!, n)} in ${d.year}, ${versus(d, hero!, look)}`, { size: 13, fill: look.theme.soft, max: look.width - margin(look.width) * 2 })
      + facts(rest.map((key) => ({ key, value: number(d.now[key], look), label: yearLabel(key, d.now[key]), note: versus(d, key, look) })), look);
    return card(look, rest.length ? 213 : 152, describe.year(d, show), body);
  },
};

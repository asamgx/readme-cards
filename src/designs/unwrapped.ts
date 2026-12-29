import { bar, box, icon, move, Pen } from "../draw.ts";
import { list, plural } from "../format.ts";
import type { Design, Look } from "../types.ts";
import { describe, legend, months, number, repoFacts, statLabel, streakItems, versus, weekBars, yearLabel } from "./shared.ts";

const pen = new Pen("archivo");

function card(look: Look, height: number, label: string, body: string): string {
  const { width: w, theme } = look;
  const top = look.title ? 26 : 0;
  const h = height + top;
  const spots = [[0.72, 1.05, 0.6, 0.75], [0.95, 1.05, 0.42, 0.6], [1.02, 1.1, 0.22, 0.4]] as const;
  const defs = theme.glow!.map(([color, opacity], i) => `<radialGradient id="g${i}"><stop stop-color="${color}" stop-opacity="${opacity}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`).join("");
  const glow = spots.map(([x, y, rx, ry], i) => `<ellipse cx="${w * x}" cy="${h * y}" rx="${w * rx}" ry="${h * ry}" fill="url(#g${i})"/>`).join("");
  return pen.svg(w, h, label, `<defs><clipPath id="c">${box(0, 0, w, h, "#000", 16)}</clipPath>${defs}</defs><g clip-path="url(#c)">${box(0, 0, w, h, theme.bg)}${glow}</g>`
    + (look.title ? pen.text(20, 30, look.title, { size: 15, bold: true, fill: theme.title, max: w - 40 }) : "") + move(top, body));
}

/** The largest size at which `s` fits, for the one word or number that fills the card. */
function big(x: number, y: number, s: string, max: number, size: number, fill: string): string {
  return pen.text(x, y, s, { size: Math.min(size, max / pen.measure(s, 1, true)), bold: true, fill });
}

export const unwrapped: Design = {
  stats(d, show, look) {
    const c = look.theme;
    const [hero, ...rest] = show;
    const room = look.width - 40;
    const starts = rest.length === 3 ? [0, 0.394, 0.711] : [0, 0.5];
    const body = big(17, 104, number(d[hero!], look), look.width - 34, 118, c.text)
      + pen.text(20, 128, statLabel(hero!, d[hero!]), { size: 14, fill: c.text })
      + rest.map((key, i) => {
        const x = 20 + room * starts[i]! + (look.icons ? 22 : 0);
        const max = 20 + room * (starts[i + 1] ?? 1) - x - 4;
        return (look.icons ? icon(key, x - 22, 145, c.icon, 15) : "")
          + pen.text(x, 159, number(d[key], look), { size: 20, bold: true, fill: c.text, max })
          + pen.text(x, 178, statLabel(key, d[key]), { size: 14, fill: c.text, max });
      }).join("");
    return card(look, rest.length ? 195 : 148, describe.stats(d, show), body);
  },

  langs(d, look, days) {
    const body = big(18, 54, d[0]!.name, look.width - 36, 46, look.theme.text)
      + bar(d, 20, 74, look.width - 40, 12, 2, 2, look.mode)
      + legend(pen, d, look, { x: 20, y: 114, step: 21, size: 14, mark: "square", gap: 16 });
    return card(look, 111 + Math.ceil(d.length / 2) * 21, describe.langs(d, days), body);
  },

  streak(d, show, look) {
    const c = look.theme;
    const [hero, ...rest] = streakItems(d, show);
    const split = rest.length ? look.width * 0.505 : look.width;
    const words = (key: string, n: number, dates: string) => key === "current" ? list(`${plural(n, "day")} in a row`, dates) : key === "longest" ? list(`${plural(n, "day")}, longest`, dates) : `${plural(n, "contribution")} ${dates}`;
    const body = big(16, 140, number(hero!.value, look, true), Math.min(split - 45, 300), 168, c.text)
      + pen.text(20, 174, words(hero!.key, hero!.value, hero!.dates), { size: 14, fill: c.text, max: split - 30 })
      + rest.map(({ key, value, dates }, i) => {
        const y = rest.length === 1 ? 88 : 114 - i * 62;
        const max = look.width - split - 16;
        return pen.text(split, y, key === "total" ? number(value, look, true) : `${value} ${plural(value, "day")}`, { size: 22, bold: true, fill: c.text, max })
          + pen.text(split, y + 21, key === "total" ? `${plural(value, "contribution")} ${dates}` : list(key, dates), { size: 14, fill: c.text, max });
      }).join("");
    return card(look, 195, describe.streak(d, show), body);
  },

  pin(d, look) {
    const c = look.theme;
    const body = big(18, 40, look.title || d.name, look.width - 40, 26, c.title)
      + pen.wrap(d.description, 14, look.width - 40, 2).map((l, i) => pen.text(20, 63 + i * 18, l, { size: 14, fill: c.text })).join("")
      + repoFacts(pen, d, look, 20, 106, { size: 14, fill: c.text, icon: c.icon, mark: "dot" });
    return card({ ...look, title: "" }, 120, describe.pin(d), body);
  },

  activity(d, look) {
    const c = look.theme;
    const x = look.width * 0.48;
    const inner = look.width - x - 20;
    const body = big(17, 112, number(d.total, look), x - 45, 118, c.text)
      + pen.text(20, 146, `${plural(d.total, "contribution")} in the last year`, { size: 14, fill: c.text, max: x - 40 })
      + weekBars(d, x, 146, inner, 118, c.icon, 2)
      + months(pen, d, x, 170, inner / d.weeks.length, c.text, 13);
    return card(look, 195, describe.activity(d), body);
  },

  year(d, show, look) {
    const c = look.theme;
    const [hero, ...rest] = show;
    const room = look.width - 40;
    const starts = rest.length === 3 ? [0, 0.33, 0.69] : [0, 0.5];
    const n = d.now[hero!];
    const body = big(17, 104, number(n, look), look.width - 34, 118, c.text)
      + pen.text(20, 140, `${yearLabel(hero!, n)} in ${d.year}, ${versus(d, hero!, look)}`, { size: 14, fill: c.text, max: room })
      + rest.map((key, i) => {
        const x = 20 + room * starts[i]!;
        const max = 20 + room * (starts[i + 1] ?? 1) - x - 8;
        return pen.text(x, 175, number(d.now[key], look), { size: 20, bold: true, fill: c.text, max })
          + pen.text(x, 194, yearLabel(key, d.now[key]), { size: 14, fill: c.text, max })
          + pen.text(x, 212, versus(d, key, look), { size: 14, fill: c.text, max });
      }).join("");
    return card(look, rest.length ? 228 : 160, describe.year(d, show), body);
  },
};

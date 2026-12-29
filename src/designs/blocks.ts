import { box, flame, icon, move, Pen } from "../draw.ts";
import { plural } from "../format.ts";
import type { Tile } from "../themes.ts";
import type { Design, Look } from "../types.ts";
import { describe, months, number, repoFacts, statLabel, streakItems, versus, weekBars, yearLabel } from "./shared.ts";

const pen = new Pen("rethink");
const GAP = 6;
const HEIGHT = 195;

type Block = { value: string; label: string; detail?: string; tile: Tile; mark?: (x: number, y: number, fill: string) => string };

/** One large block, with up to three smaller ones beside it. */
function mosaic([hero, ...rest]: Block[], width: number, share: number): string {
  if (!hero) return "";
  const w = rest.length ? Math.round(width * share) : width;
  const f = hero.tile.text;
  const max = w - 28;
  let out = box(0, 0, w, HEIGHT, hero.tile.fill, 12) + (hero.mark?.(w - 30, 14, hero.tile.icon ?? f) ?? "");
  out += pen.text(13, hero.detail === undefined ? 146 : 104, hero.value, { size: 76, bold: true, track: -3, fill: f, max });
  out += hero.detail === undefined
    ? pen.text(18, 176, hero.label, { size: 14, fill: f, max })
    : pen.text(18, 146, hero.label, { size: 24, bold: true, fill: f, max }) + pen.text(18, 174, hero.detail, { size: 14, fill: f, max });

  const x = w + GAP;
  const side = width - x;
  const half = (HEIGHT - GAP) / 2;
  const spots: [number, number, number, number][] =
    rest.length === 1 ? [[x, 0, side, HEIGHT]]
    : rest.length === 2 ? [[x, 0, side, half], [x, half + GAP, side, half]]
    : [[x, 0, side, half], [x, half + GAP, (side - GAP) / 2, half], [x + (side + GAP) / 2, half + GAP, (side - GAP) / 2, half]];
  rest.forEach((b, i) => {
    const [bx, by, bw, bh] = spots[i]!;
    const roomy = bw > 120;
    out += box(bx, by, bw, bh, b.tile.fill, 12);
    out += pen.text(bx + 14, by + 42, b.value, { size: 38, bold: true, track: -1, fill: b.tile.text, max: bw - (roomy && b.mark ? 52 : 22) });
    out += pen.text(bx + 14, by + bh - 14, [b.label, b.detail].filter(Boolean).join(" "), { size: b.detail === undefined ? 14 : 13, fill: b.tile.text, max: bw - 26 });
    if (roomy && b.mark) out += b.mark(bx + bw - 30, by + 14, b.tile.icon ?? b.tile.text);
  });
  return out;
}

function finish(look: Look, height: number, label: string, body: string): string {
  const top = look.title ? 34 : 0;
  const heading = look.title ? pen.text(2, 21, look.title, { size: 20, bold: true, fill: look.theme.title, max: look.width - 4 }) : "";
  return pen.svg(look.width, height + top, label, heading + move(top, body));
}

export const blocks: Design = {
  stats(d, show, look) {
    const t = look.theme.tiles!;
    const order = [t.yellow, t.coral, t.pink, t.green];
    const items = show.map((key, i): Block => ({
      value: number(d[key], look, true),
      label: statLabel(key, d[key]),
      tile: order[i]!,
      mark: look.icons ? (x, y, fill) => icon(key, x, y, fill) : undefined,
    }));
    return finish(look, HEIGHT, describe.stats(d, show), mosaic(items, look.width, 0.562));
  },

  langs(d, look, days) {
    const t = look.theme.tiles!;
    const [first, ...rest] = d;
    const w = rest.length ? Math.round(look.width * 0.395) : look.width;
    let body = box(0, 0, w, HEIGHT, t.green.fill, 12);
    body += pen.text(14, 42, Math.round(first!.percent) + "%", { size: 38, bold: true, track: -1, fill: t.green.text });
    body += pen.text(16, 176, first!.name, { size: 24, bold: true, fill: t.green.text, max: w - 30 });
    if (rest.length) {
      const x = w + GAP;
      const start = x + 92;
      const scale = Math.min(3.6, (look.width - 52 - start) / rest[0]!.percent);
      body += box(x, 0, look.width - x, HEIGHT, t.plain.fill, 12);
      rest.forEach((l, i) => {
        const y = 30 + i * 24;
        body += pen.text(x + 14, y, l.name, { size: 13, fill: t.plain.text, max: 72 });
        body += box(start, y - 9, Math.max(2, l.percent * scale), 9, look.theme.icon, 2);
        body += pen.text(look.width - 14, y, l.percent.toFixed(1), { size: 13, fill: t.plain.text, anchor: "end" });
      });
    }
    return finish(look, HEIGHT, describe.langs(d, days), body);
  },

  streak(d, show, look) {
    const t = look.theme.tiles!;
    const style = {
      current: { tile: t.coral, label: (n: number) => plural(n, "day") + " in a row" },
      total: { tile: t.yellow, label: (n: number) => plural(n, "contribution") },
      longest: { tile: t.green, label: () => "day record" },
    };
    const items = streakItems(d, show).map(({ key, value, dates }): Block => ({
      value: number(value, look, true),
      label: style[key].label(value) + (key === "longest" && show[0] !== "longest" && dates ? "," : ""),
      detail: dates,
      tile: style[key].tile,
      mark: key === "current" && look.icons ? (x, y, fill) => flame(x + 8, y, fill) : undefined,
    }));
    return finish(look, HEIGHT, describe.streak(d, show), mosaic(items, look.width, 0.481));
  },

  pin(d, look) {
    const { fill, text, icon: star = text } = look.theme.tiles!.pink;
    const max = look.width - 32;
    const body = box(0, 0, look.width, 120, fill, 12)
      + pen.text(16, 36, look.title || d.name, { size: 24, bold: true, fill: text, max })
      + pen.wrap(d.description, 13, max, 2).map((l, i) => pen.text(16, 60 + i * 18, l, { size: 13, fill: text })).join("")
      + repoFacts(pen, d, look, 16, 106, { size: 13, fill: text, icon: star, mark: "none" });
    return pen.svg(look.width, 120, describe.pin(d), body);
  },

  activity(d, look) {
    const { yellow, plain } = look.theme.tiles!;
    const w = Math.max(170, Math.round(look.width * 0.29));
    const x = w + GAP;
    const inner = look.width - x - 32;
    const body = mosaic([{ value: number(d.total, look, true), label: plural(d.total, "contribution"), detail: "in the last year", tile: yellow }], w, 1)
      + box(x, 0, look.width - x, HEIGHT, plain.fill, 12)
      + weekBars(d, x + 16, 158, inner, 136, look.theme.icon, 2)
      + months(pen, d, x + 16, 180, inner / d.weeks.length, plain.text);
    return finish(look, HEIGHT, describe.activity(d), body);
  },

  year(d, show, look) {
    const t = look.theme.tiles!;
    const tiles = [t.yellow, t.coral, t.pink, t.green];
    const [hero, ...rest] = show;
    const w = rest.length ? Math.round(look.width * 0.5) : look.width;
    const x = w + GAP;
    const side = look.width - x;
    const h = (HEIGHT - GAP * (rest.length - 1)) / rest.length;
    let body = mosaic([{
      value: number(d.now[hero!], look, true),
      label: yearLabel(hero!, d.now[hero!]),
      detail: `in ${d.year}, ${versus(d, hero!, look, true)}`,
      tile: tiles[0]!,
      mark: look.icons ? (mx, my, fill) => icon(hero!, mx, my, fill) : undefined,
    }], w, 1);
    rest.forEach((key, i) => {
      const { fill, text } = tiles[i + 1]!;
      const y = i * (h + GAP);
      const mid = y + h / 2;
      const words = { size: 13, fill: text, anchor: "end", max: side * 0.52 - 14 } as const;
      body += box(x, y, side, h, fill, 12)
        + pen.text(x + 14, mid + 11, number(d.now[key], look, true), { size: 32, bold: true, track: -1, fill: text, max: side * 0.48 - 20 })
        + pen.text(look.width - 14, mid - 4, yearLabel(key, d.now[key]), words)
        + pen.text(look.width - 14, mid + 14, versus(d, key, look, true), words);
    });
    return finish(look, HEIGHT, describe.year(d, show), body);
  },
};

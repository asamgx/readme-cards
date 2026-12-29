import assert from "node:assert/strict";
import { test } from "node:test";
import { shareOut } from "../src/designs/squares.ts";
import { errorCard } from "../src/error-card.ts";
import { designs } from "../src/handler.ts";
import { readLook, widths, type Card } from "../src/options.ts";
import { designNames, paletteNames, palettes } from "../src/themes.ts";
import type { StatKey, StreakKey, YearKey } from "../src/types.ts";
import * as sample from "./sample.ts";
import { checkSvg } from "./svg.ts";

const subsets = <T>(all: T[]) => Array.from({ length: 2 ** all.length - 1 }, (_, i) => all.filter((_, b) => ((i + 1) >> b) & 1));
const stats = subsets<StatKey>(["commits", "prs", "stars", "issues"]);
const streaks = subsets<StreakKey>(["current", "total", "longest"]);
const years = subsets<YearKey>(["contributions", "commits", "prs", "days"]);
const none = { length: 0, start: "", end: "" };
const nasty = `<script>&"'\u0000]]> ** 日本語 😀 ${"long ".repeat(40)}`;

for (const name of designNames) {
  const d = designs[name];
  test(`${name}: every card is valid at every width, theme and choice of parts`, () => {
    for (const theme of ["light", "dark"]) for (const size of [0, 1, 2]) for (const extra of ["", "hide_title=true", "title=Hi&show_icons=false&short_numbers=false&bg_color=123&icon_color=abcdef"]) {
      const look = (card: Card) => readLook(new URLSearchParams(`design=${name}&theme=${theme}&width=${widths[card][size]}&${extra}`), card).look;
      for (const show of stats) {
        checkSvg(d.stats(sample.stats, show, look("stats")));
        checkSvg(d.stats({ name: nasty, commits: 1_234_567, prs: 1, stars: 98_765, issues: 0 }, show, look("stats")));
      }
      for (const show of streaks) {
        checkSvg(d.streak(sample.streak, show, look("streak")));
        checkSvg(d.streak({ today: "2026-01-01", total: 0, first: "", current: none, longest: none }, show, look("streak")));
        checkSvg(d.streak({ ...sample.streak, total: 1_234_567, current: { length: 1234, start: "2023-08-14", end: "2026-12-29" } }, show, look("streak")));
      }
      for (const show of years) {
        checkSvg(d.year(sample.year, show, look("year")));
        checkSvg(d.year({ year: 2027, now: { contributions: 1, commits: 0, prs: 1, days: 1 }, before: { contributions: 1_234_567, commits: 98_765, prs: 0, days: 1 } }, show, look("year")));
      }
      for (let n = 1; n <= 8; n++) checkSvg(d.langs(sample.langs.slice(0, n).map((l) => ({ ...l, name: n === 3 ? nasty : l.name })), look("top-langs")));
      checkSvg(d.pin(sample.repo, look("pin")));
      checkSvg(d.pin({ name: nasty, description: nasty, stars: 12_345 }, look("pin")));
      checkSvg(d.pin({ name: "a", description: "", stars: 0 }, look("pin")));
      checkSvg(d.activity(sample.activity, look("activity")));
      checkSvg(d.activity({ total: 0, weeks: [[{ date: "2026-12-29", count: 0, level: 0 }]] }, look("activity")));
    }
  });

  test(`${name}: a custom title is shown and escaped`, () => {
    const { look } = readLook(new URLSearchParams({ design: name, title: "Hi <b>" }), "stats");
    const svg = d.stats(sample.stats, ["commits"], look);
    assert.match(svg, />Hi &#60;b&#62;</);
    assert.doesNotMatch(svg, /<b>/);
  });

  test(`${name}: color overrides are used`, () => {
    const { look } = readLook(new URLSearchParams({ design: name, bg_color: "0a0b0c", icon_color: "#0D0E0F", text_color: "010203", title_color: "040506", title: "T" }), "top-langs");
    const svg = d.langs(sample.langs, look) + d.stats(sample.stats, ["commits", "prs"], look);
    for (const c of ["#0a0b0c", "#010203", "#040506"]) assert.ok(svg.includes(c), c);
    if (name !== "sentences") assert.ok(svg.includes("#0d0e0f"));
  });
}

test("numbers are never cut short", () => {
  const huge = { ...sample.stats, commits: 1_234_567, prs: 123_456, stars: 98_765, issues: 45_678 };
  for (const name of designNames) for (const short of ["", "true", "false"]) {
    const look = (card: Card) => readLook(new URLSearchParams(`design=${name}&short_numbers=${short}&width=${widths[card][1]}`), card).look;
    const d = designs[name];
    for (const svg of [d.stats(huge, ["commits", "prs", "stars", "issues"], look("stats")), d.activity({ ...sample.activity, total: 1_234_567 }, look("activity")), d.streak({ ...sample.streak, total: 1_234_567 }, ["current", "total", "longest"], look("streak")), d.year({ ...sample.year, now: { contributions: 1_234_567, commits: 987_654, prs: 123_456, days: 366 } }, ["contributions", "commits", "prs", "days"], look("year"))]) {
      assert.doesNotMatch(svg, />[\d.,]+…</, name);
    }
  }
});

test("the year card never cuts a comparison short", () => {
  for (const name of designNames) for (const width of [360, 420]) {
    const { look } = readLook(new URLSearchParams(`design=${name}&width=${width}`), "year");
    assert.doesNotMatch(designs[name].year(sample.year, ["contributions", "commits", "prs", "days"], look), /…/, `${name} ${width}`);
  }
});

test("language squares always add up", () => {
  for (const n of [80, 130, 330]) assert.equal(shareOut(sample.langs, n).reduce((a, b) => a + b), n);
});

test("error cards are valid", () => {
  checkSvg(errorCard(nasty, true));
  checkSvg(errorCard("Short.", false));
});

test("palettes: every text and bar can be read on its tile", () => {
  const light = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
  };
  const contrast = (a: string, b: string) => {
    const [x, y] = [light(a), light(b)].sort((m, n) => n - m);
    return (x! + 0.05) / (y! + 0.05);
  };
  for (const name of paletteNames) for (const mode of ["light", "dark"] as const) {
    const { tiles, icon } = palettes[name][mode];
    for (const [tile, { fill, text }] of Object.entries(tiles)) assert.ok(contrast(fill, text) >= 4.5, `${name} ${mode} ${tile}: ${contrast(fill, text).toFixed(2)}`);
    assert.ok(contrast(icon, tiles.plain.fill) >= 3, `${name} ${mode} bars: ${contrast(icon, tiles.plain.fill).toFixed(2)}`);
  }
});

test("palette recolors blocks, defaults to sunflower and is refused by other designs", () => {
  const theme = (query: string) => readLook(new URLSearchParams(query), "stats").look.theme;
  assert.deepEqual(theme(""), theme("palette=sunflower"));
  assert.equal(theme("").tiles!.yellow.fill, palettes.sunflower.light.tiles.yellow.fill);
  assert.equal(theme("palette=Pigeon&theme=dark").tiles!.yellow.fill, palettes.pigeon.dark.tiles.yellow.fill);
  assert.throws(() => theme("palette=pigeon&design=tidy"), /only works with design=blocks/);
  assert.throws(() => theme("palette=nope"), /palette must be one of: sunflower, pigeon/);
});

test("a year is compared with the same days last year", () => {
  const { look } = readLook(new URLSearchParams("design=sentences"), "year");
  const text = (now: number, before: number) => designs.sentences.year({ ...sample.year, now: { ...sample.year.now, prs: now }, before: { ...sample.year.before, prs: before } }, ["prs"], look);
  assert.match(text(5, 4), /in 2026, up from 4\./);
  assert.match(text(3, 4), /down from 4\./);
  assert.match(text(4, 4), /level with 4\./);
});

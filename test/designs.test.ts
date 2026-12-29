import assert from "node:assert/strict";
import { test } from "node:test";
import { shareOut } from "../src/designs/squares.ts";
import { errorCard } from "../src/error-card.ts";
import { designs } from "../src/handler.ts";
import { readLook, widths, type Card } from "../src/options.ts";
import { designNames } from "../src/themes.ts";
import type { StatKey, StreakKey } from "../src/types.ts";
import * as sample from "./sample.ts";
import { checkSvg } from "./svg.ts";

const subsets = <T>(all: T[]) => Array.from({ length: 2 ** all.length - 1 }, (_, i) => all.filter((_, b) => ((i + 1) >> b) & 1));
const stats = subsets<StatKey>(["commits", "prs", "stars", "issues"]);
const streaks = subsets<StreakKey>(["current", "total", "longest"]);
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
    for (const svg of [d.stats(huge, ["commits", "prs", "stars", "issues"], look("stats")), d.activity({ ...sample.activity, total: 1_234_567 }, look("activity")), d.streak({ ...sample.streak, total: 1_234_567 }, ["current", "total", "longest"], look("streak"))]) {
      assert.doesNotMatch(svg, />[\d.,]+…</, name);
    }
  }
});

test("language squares always add up", () => {
  for (const n of [80, 130, 330]) assert.equal(shareOut(sample.langs, n).reduce((a, b) => a + b), n);
});

test("error cards are valid", () => {
  checkSvg(errorCard(nasty, true));
  checkSvg(errorCard("Short.", false));
});

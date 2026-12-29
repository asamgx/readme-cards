// Draws every design with sample data into samples/, to check by eye. Never calls GitHub.
// Options work as in a URL: npm run samples -- "title=Hello&width=600". Use drop=issues,total to hide parts.
import { mkdirSync, writeFileSync } from "node:fs";
import { designs } from "../src/handler.ts";
import { readLook, type Card } from "../src/options.ts";
import { designNames } from "../src/themes.ts";
import type { StatKey, StreakKey, YearKey } from "../src/types.ts";
import * as sample from "../test/sample.ts";

const out = new URL("../samples/", import.meta.url);
mkdirSync(out, { recursive: true });
const extra = new URLSearchParams(process.argv[2] ?? "");
const keep = <T extends string>(...keys: T[]) => keys.filter((k) => !extra.get("drop")?.includes(k));
const cards: Card[] = ["streak", "stats", "top-langs", "pin", "activity", "year"];
let html = '<!doctype html><meta charset="utf-8"><title>Samples</title><style>body{margin:0;font:14px system-ui}div{display:flex}section{width:860px;padding:14px;text-align:center}section+section{background:#0d1117}img{margin:2px}</style>';

for (const name of designNames) {
  html += "<div>";
  for (const theme of ["light", "dark"]) {
    html += "<section>";
    for (const card of cards) {
      const q = new URLSearchParams({ ...Object.fromEntries(extra), design: name, theme });
      if (name !== "blocks") q.delete("palette");
      const { look } = readLook(q, card);
      const d = designs[name];
      const svg = card === "stats" ? d.stats(sample.stats, keep<StatKey>("commits", "prs", "stars", "issues"), look)
        : card === "top-langs" ? d.langs(sample.langs, look)
        : card === "activity" ? d.activity(sample.activity, look)
        : card === "year" ? d.year(sample.year, keep<YearKey>("contributions", "commits", "prs", "days"), look)
        : card === "streak" ? d.streak(sample.streak, keep<StreakKey>("current", "total", "longest"), look)
        : d.pin(sample.repo, look);
      writeFileSync(new URL(`${name}-${card}-${theme}.svg`, out), svg);
      html += `<img src="${name}-${card}-${theme}.svg" alt="${name} ${card} ${theme}"> `;
    }
    html += "</section>";
  }
  html += "</div>";
}
writeFileSync(new URL("index.html", out), html);

import { advances, fontData, type FontName } from "./fonts.ts";
import type { Mode } from "./themes.ts";

export const escape = (s: string) =>
  s.replace(/[^\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const SYSTEM = "-apple-system,BlinkMacSystemFont,'Segoe UI','Noto Sans',Helvetica,Arial,sans-serif";

export type Style = {
  size: number;
  fill: string;
  bold?: boolean;
  anchor?: "middle" | "end";
  /** Shrink, then cut, the text to stay within this width. */
  max?: number;
  track?: number;
};

/** Measures and draws text in one typeface with a regular and a bold weight. */
export class Pen {
  readonly css: string;
  readonly family: string;
  private readonly regular: FontName;
  private readonly heavy: FontName;
  private readonly weights: [number, number];
  private readonly scale: number;

  constructor(font: "system" | "rethink" | "archivo") {
    const embedded = font !== "system";
    this.regular = font === "archivo" ? "archivo-500" : "rethink-500";
    this.heavy = font === "archivo" ? "archivo-wide-800" : "rethink-800";
    this.weights = embedded ? [500, 800] : [400, 600];
    // System fonts differ between devices, so allow a little extra room.
    this.scale = embedded ? 1 : 1.08;
    this.family = embedded ? `Card,${SYSTEM}` : SYSTEM;
    const face = (name: FontName, weight: number) =>
      `@font-face{font-family:Card;font-weight:${weight};src:url(data:font/woff2;base64,${fontData[name]}) format('woff2')}`;
    this.css = embedded ? face(this.regular, 500) + face(this.heavy, 800) : "";
  }

  measure(s: string, size: number, bold = false, track = 0): number {
    const widths = advances[bold ? this.heavy : this.regular];
    let sum = 0;
    for (const c of s) sum += (widths[c] ?? (c.codePointAt(0)! > 0x2e80 ? 1 : 0.65)) * size * this.scale + track;
    return sum;
  }

  cut(s: string, size: number, max: number, bold = false, track = 0): string {
    if (this.measure(s, size, bold, track) <= max) return s;
    const chars = [...s];
    while (chars.length && this.measure(chars.join("").trimEnd() + "…", size, bold, track) > max) chars.pop();
    return chars.join("").trimEnd() + "…";
  }

  wrap(s: string, size: number, max: number, lines: number): string[] {
    const out: string[] = [];
    let line = "";
    for (const word of s.split(/\s+/).filter(Boolean)) {
      const next = line ? `${line} ${word}` : word;
      if (line && this.measure(next, size) > max) {
        out.push(line);
        line = word;
      } else line = next;
    }
    if (line) out.push(line);
    const kept = out.slice(0, lines);
    if (out.length > lines) kept[lines - 1] += " " + out[lines];
    return kept.map((l) => this.cut(l, size, max));
  }

  text(x: number, y: number, value: string | number, { size, fill, bold, anchor, max, track = 0 }: Style): string {
    let s = String(value);
    if (max) {
      const wide = this.measure(s, size, bold, track);
      if (wide > max) {
        // Words can be cut once they get too small. A cut number would be wrong, so those keep shrinking.
        const least = /^[\d.,KM%]+$/.test(s) ? 0 : 0.7;
        const shrunk = size * Math.max(least, max / wide);
        track *= shrunk / size;
        size = shrunk;
        s = this.cut(s, size, max + 0.01, bold, track);
      }
    }
    return `<text x="${r(x)}" y="${r(y)}" font-size="${r(size)}" font-weight="${this.weights[bold ? 1 : 0]}" fill="${fill}"${anchor ? ` text-anchor="${anchor}"` : ""}${track ? ` letter-spacing="${r(track)}"` : ""}>${escape(s)}</text>`;
  }

  svg(width: number, height: number, label: string, body: string): string {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${r(height)}" viewBox="0 0 ${width} ${r(height)}" role="img" aria-labelledby="t"><title id="t">${escape(label)}</title>${this.css && `<style>${this.css}</style>`}<g font-family="${this.family}">${body}</g></svg>`;
  }
}

const r = (n: number) => Math.round(n * 100) / 100;

export const box = (x: number, y: number, w: number, h: number, fill: string, radius = 0, extra = "") =>
  `<rect x="${r(x)}" y="${r(y)}" width="${r(w)}" height="${r(h)}" rx="${radius}" fill="${fill}"${extra && " " + extra}/>`;
export const dot = (x: number, y: number, fill: string) => `<circle cx="${r(x)}" cy="${r(y)}" r="5" fill="${fill}"/>`;
export const move = (y: number, body: string) => (y ? `<g transform="translate(0 ${r(y)})">${body}</g>` : body);

/** One bar split by share. Returns the pieces, `gap` apart. */
export function bar(items: { percent: number; color: string }[], x: number, y: number, w: number, h: number, gap: number, radius: number, mode: Mode): string {
  const room = w - gap * (items.length - 1);
  return items
    .map(({ percent, color }) => {
      const piece = Math.max(1, (percent / 100) * room);
      const out = box(x, y, piece, h, visible(color, mode), radius);
      x += piece + gap;
      return out;
    })
    .join("");
}

/** GitHub's darkest language colors, such as Lua's navy, vanish on a dark card. Lighten those. */
export function visible(color: string, mode: Mode): string {
  const n = parseInt(color.slice(1), 16);
  const rgb = [n >> 16, (n >> 8) & 255, n & 255];
  const light = (rgb[0]! * 0.299 + rgb[1]! * 0.587 + rgb[2]! * 0.114) / 255;
  if (mode === "light" || light > 0.2) return color;
  return "#" + rgb.map((c) => Math.round(c + (255 - c) * 0.42).toString(16).padStart(2, "0")).join("");
}

// Icon shapes are from GitHub's Octicons (MIT).
const paths = {
  stars: "M8 .25a.75.75 0 01.673.418l1.882 3.815 4.21.612a.75.75 0 01.416 1.279l-3.046 2.97.719 4.192a.75.75 0 01-1.088.791L8 12.347l-3.766 1.98a.75.75 0 01-1.088-.79l.72-4.194L.818 6.374a.75.75 0 01.416-1.28l4.21-.611L7.327.668A.75.75 0 018 .25zm0 2.445L6.615 5.5a.75.75 0 01-.564.41l-3.097.45 2.24 2.184a.75.75 0 01.216.664l-.528 3.084 2.769-1.456a.75.75 0 01.698 0l2.77 1.456-.53-3.084a.75.75 0 01.216-.664l2.24-2.183-3.096-.45a.75.75 0 01-.564-.41L8 2.694v.001z",
  commits: "M1.643 3.143L.427 1.927A.25.25 0 000 2.104V5.75c0 .138.112.25.25.25h3.646a.25.25 0 00.177-.427L2.715 4.215a6.5 6.5 0 11-1.18 4.458.75.75 0 10-1.493.154 8.001 8.001 0 101.6-5.684zM7.75 4a.75.75 0 01.75.75v2.992l2.028.812a.75.75 0 01-.557 1.392l-2.5-1A.75.75 0 017 8.25v-3.5A.75.75 0 017.75 4z",
  prs: "M7.177 3.073L9.573.677A.25.25 0 0110 .854v4.792a.25.25 0 01-.427.177L7.177 3.427a.25.25 0 010-.354zM3.75 2.5a.75.75 0 100 1.5.75.75 0 000-1.5zm-2.25.75a2.25 2.25 0 113 2.122v5.256a2.251 2.251 0 11-1.5 0V5.372A2.25 2.25 0 011.5 3.25zM11 2.5h-1V4h1a1 1 0 011 1v5.628a2.251 2.251 0 101.5 0V5A2.5 2.5 0 0011 2.5zm1 10.25a.75.75 0 111.5 0 .75.75 0 01-1.5 0zM3.75 12a.75.75 0 100 1.5.75.75 0 000-1.5z",
  issues: "M8 1.5a6.5 6.5 0 100 13 6.5 6.5 0 000-13zM0 8a8 8 0 1116 0A8 8 0 010 8zm9 3a1 1 0 11-2 0 1 1 0 012 0zm-.25-6.25a.75.75 0 00-1.5 0v3.5a.75.75 0 001.5 0v-3.5z",
  // These two are drawn here.
  contributions: "M1 9h3v6H1zM6.5 5h3v10h-3zM12 1h3v14h-3z",
  days: "M4 0h1.5v2h5V0H12v2h2a1 1 0 011 1v12a1 1 0 01-1 1H2a1 1 0 01-1-1V3a1 1 0 011-1h2zM2.5 6.5v8h11v-8z",
  repo: "M2 2.5A2.5 2.5 0 014.5 0h8.75a.75.75 0 01.75.75v12.5a.75.75 0 01-.75.75h-2.5a.75.75 0 110-1.5h1.75v-2h-8a1 1 0 00-.714 1.7.75.75 0 01-1.072 1.05A2.495 2.495 0 012 11.5v-9zm10.5-1V9h-8c-.356 0-.694.074-1 .208V2.5a1 1 0 011-1h8zM5 12.25v3.25a.25.25 0 00.4.2l1.45-1.087a.25.25 0 01.3 0L8.6 15.7a.25.25 0 00.4-.2v-3.25a.25.25 0 00-.25-.25h-3.5a.25.25 0 00-.25.25z",
};
export type IconName = keyof typeof paths;
export const icon = (name: IconName, x: number, y: number, fill: string, size = 16) =>
  `<path transform="translate(${r(x)} ${r(y)}) scale(${size / 16})" fill="${fill}" fill-rule="evenodd" d="${paths[name]}"/>`;
export const flame = (x: number, y: number, fill: string) =>
  `<path transform="translate(${r(x)} ${r(y)})" fill="${fill}" d="M1.5.67S2.24 3.32 2.24 5.47C2.24 7.53.89 9.2-1.17 9.2-3.23 9.2-4.79 7.53-4.79 5.47l.03-.36C-6.78 7.51-8 10.62-8 13.99-8 18.41-4.42 22 0 22s8-3.59 8-8.01C8 8.6 5.41 3.79 1.5.67ZM-.29 19c-1.78 0-3.22-1.4-3.22-3.14 0-1.62 1.05-2.76 2.81-3.12 1.77-.36 3.6-1.21 4.62-2.58.39 1.29.59 2.65.59 4.04C4.51 16.85 2.36 19-.29 19Z"/>`;

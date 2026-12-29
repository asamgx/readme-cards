import { designNames, paletteNames, palettes, themes, type DesignName, type Mode, type Theme } from "./themes.ts";
import { CardError, type Look } from "./types.ts";

/** Default, smallest and largest width of each card. */
export const widths = { stats: [420, 320, 900], "top-langs": [380, 300, 900], streak: [495, 400, 900], pin: [400, 280, 900], activity: [804, 400, 900], year: [420, 360, 900] } as const;
export type Card = keyof typeof widths;

function flag(q: URLSearchParams, name: string): boolean | undefined {
  const v = q.get(name)?.toLowerCase();
  if (v === undefined || v === "") return undefined;
  if (v === "true" || v === "1") return true;
  if (v === "false" || v === "0") return false;
  throw new CardError(`${name} must be true or false.`);
}

function choice<T extends string>(q: URLSearchParams, name: string, options: readonly T[], fallback: T): T {
  const v = q.get(name)?.toLowerCase() || fallback;
  if (!options.includes(v as T)) throw new CardError(`${name} must be one of: ${options.join(", ")}.`);
  return v as T;
}

export function whole(q: URLSearchParams, name: string, fallback: number, min: number, max: number): number {
  const v = q.get(name);
  if (!v) return fallback;
  const n = /^\d{1,5}$/.test(v) ? Number(v) : NaN;
  if (!(n >= min && n <= max)) throw new CardError(`${name} must be a whole number from ${min} to ${max}.`);
  return n;
}

function color(q: URLSearchParams, name: string): string | undefined {
  const v = q.get(name)?.replace(/^#/, "");
  if (!v) return undefined;
  if (!/^([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(v)) throw new CardError(`${name} must be a hex color, such as 1F222E.`);
  return "#" + v.toLowerCase();
}

export const items = (q: URLSearchParams, name: string) => (q.get(name) ?? "").split(",").map((s) => s.trim()).filter(Boolean);

/** The parts of a card left after `hide`. */
export function visibleParts<T extends string>(q: URLSearchParams, all: readonly T[]): T[] {
  const hide = items(q, "hide").map((h) => h.toLowerCase());
  const unknown = hide.find((h) => !all.includes(h as T));
  if (unknown) throw new CardError(`hide can only list: ${all.join(", ")}.`);
  const left = all.filter((k) => !hide.includes(k));
  if (!left.length) throw new CardError("hide leaves nothing to show.");
  return left;
}

function recolor(theme: Theme, q: URLSearchParams): Theme {
  const [bg, title, icon, text] = ["bg_color", "title_color", "icon_color", "text_color"].map((n) => color(q, n));
  const out: Theme = { ...theme, bg: bg ?? theme.bg, title: title ?? theme.title, icon: icon ?? theme.icon, text: text ?? theme.text, soft: text ?? theme.soft };
  if (theme.tiles) {
    out.bg = theme.bg;
    out.tiles = Object.fromEntries(Object.entries(theme.tiles).map(([k, t]) => [k, { fill: bg ?? t.fill, text: text ?? t.text, icon }])) as Theme["tiles"];
  }
  return out;
}

export function readLook(q: URLSearchParams, card: Card): { design: DesignName; look: Look } {
  const design = choice(q, "design", designNames, "blocks");
  const mode = choice<Mode>(q, "theme", ["light", "dark"], "light");
  const palette = choice(q, "palette", paletteNames, "sunflower");
  if (q.get("palette") && design !== "blocks") throw new CardError("palette only works with design=blocks.");
  const [width, min, max] = widths[card];
  const title = q.get("title")?.trim().slice(0, 100);
  return {
    design,
    look: {
      mode,
      width: whole(q, "width", width, min, max),
      theme: recolor(design === "blocks" ? palettes[palette][mode] : themes[design][mode], q),
      title: flag(q, "hide_title") ? "" : title || undefined,
      icons: flag(q, "show_icons") ?? true,
      short: flag(q, "short_numbers"),
    },
  };
}

// Every color the cards use. To change a look, edit the values here.

export type Mode = "light" | "dark";
export type DesignName = "blocks" | "tidy" | "squares" | "sentences" | "unwrapped";
export type Tile = { fill: string; text: string; icon?: string };

export type Theme = {
  /** Card background. "none" leaves the page showing through. */
  bg: string;
  line: string;
  title: string;
  icon: string;
  text: string;
  /** Secondary text. */
  soft: string;
  /** Blocks only: the colored tiles, in the order they are used. */
  tiles?: { yellow: Tile; coral: Tile; pink: Tile; green: Tile; plain: Tile };
  /** Squares only: empty squares. Lit squares use `icon`. */
  empty?: string;
  /** Unwrapped only: the glow, as [color, opacity]. */
  glow?: [string, number][];
};

export const themes: Record<DesignName, Record<Mode, Theme>> = {
  blocks: {
    light: {
      bg: "none", line: "none", title: "#16141f", icon: "#12805a", text: "#16141f", soft: "#45424f",
      tiles: {
        yellow: { fill: "#ffc936", text: "#16141f" },
        coral: { fill: "#ff5b3a", text: "#16141f" },
        pink: { fill: "#f6a9c0", text: "#16141f" },
        green: { fill: "#12805a", text: "#eafbe9" },
        plain: { fill: "#ecebe7", text: "#16141f" },
      },
    },
    dark: {
      bg: "none", line: "none", title: "#f3f0e8", icon: "#2f9e77", text: "#f3f0e8", soft: "#b5b0bd",
      tiles: {
        yellow: { fill: "#ffc936", text: "#16141f" },
        coral: { fill: "#3d150d", text: "#ff7f61" },
        pink: { fill: "#512236", text: "#f9b6cb" },
        green: { fill: "#0c4a35", text: "#d8f5e2" },
        plain: { fill: "#292631", text: "#f3f0e8" },
      },
    },
  },
  tidy: {
    light: { bg: "#f4f4f8", line: "#d9dae4", title: "#c42552", icon: "#a86a00", text: "#1f222e", soft: "#5c6178" },
    dark: { bg: "#1f222e", line: "#383c4d", title: "#f85d7f", icon: "#f8d866", text: "#ffffff", soft: "#a9afc4" },
  },
  squares: {
    light: { bg: "#ffffff", line: "#d1d9e0", title: "#1f2328", icon: "#26863f", text: "#1f2328", soft: "#59636e", empty: "#ebedf0" },
    dark: { bg: "#0d1117", line: "#3d444d", title: "#f0f6fc", icon: "#34c94f", text: "#f0f6fc", soft: "#9198a1", empty: "#1b212a" },
  },
  sentences: {
    light: { bg: "none", line: "none", title: "#1f2328", icon: "#59636e", text: "#1f2328", soft: "#59636e" },
    dark: { bg: "none", line: "none", title: "#f0f6fc", icon: "#9198a1", text: "#f0f6fc", soft: "#9198a1" },
  },
  unwrapped: {
    light: {
      bg: "#f7f5f1", line: "none", title: "#16141f", icon: "#16141f", text: "#16141f", soft: "#16141f",
      glow: [["#6a2bd9", 0.35], ["#ff5b3a", 0.6], ["#ffc936", 0.85]],
    },
    dark: {
      bg: "#09090c", line: "none", title: "#f7f5f1", icon: "#f7f5f1", text: "#f7f5f1", soft: "#f7f5f1",
      glow: [["#6a2bd9", 0.8], ["#ff5b3a", 0.55], ["#ffc936", 0.3]],
    },
  },
};

export const designNames = Object.keys(themes) as DesignName[];

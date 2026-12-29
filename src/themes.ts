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

/** The colors of the blocks design. The names of the tiles are the ones sunflower gives them. */
export const palettes = {
  sunflower: {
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
  pigeon: {
    light: {
      bg: "none", line: "none", title: "#1b1b2e", icon: "#465ea8", text: "#1b1b2e", soft: "#4a4963",
      tiles: {
        yellow: { fill: "#c9aaf8", text: "#1b1b2e" },
        coral: { fill: "#ffb27a", text: "#1b1b2e" },
        pink: { fill: "#465ea8", text: "#ffffff" },
        green: { fill: "#ff7b8a", text: "#1b1b2e" },
        plain: { fill: "#ebe9f2", text: "#1b1b2e" },
      },
    },
    dark: {
      bg: "none", line: "none", title: "#efeaff", icon: "#ff7b8a", text: "#efeaff", soft: "#aeaac6",
      tiles: {
        yellow: { fill: "#c9aaf8", text: "#1b1b2e" },
        coral: { fill: "#3b2413", text: "#ffb27a" },
        pink: { fill: "#28376b", text: "#c9d5ff" },
        green: { fill: "#4b1c29", text: "#ffb3bd" },
        plain: { fill: "#26263c", text: "#efeaff" },
      },
    },
  },
  velvia: {
    light: {
      bg: "none", line: "none", title: "#10241b", icon: "#0b6b49", text: "#10241b", soft: "#41524a",
      tiles: {
        yellow: { fill: "#0b6b49", text: "#ffffff" },
        coral: { fill: "#f6a9c0", text: "#10241b" },
        pink: { fill: "#f0583c", text: "#10241b" },
        green: { fill: "#9fc7f0", text: "#10241b" },
        plain: { fill: "#e9ede6", text: "#10241b" },
      },
    },
    dark: {
      bg: "none", line: "none", title: "#eaf4ec", icon: "#f0583c", text: "#eaf4ec", soft: "#a5b5ab",
      tiles: {
        yellow: { fill: "#4fc794", text: "#10241b" },
        coral: { fill: "#47212f", text: "#f8b0c5" },
        pink: { fill: "#5a1d12", text: "#ffb5a3" },
        green: { fill: "#1a3450", text: "#c4e0fb" },
        plain: { fill: "#1e2d26", text: "#eaf4ec" },
      },
    },
  },
  desert: {
    light: {
      bg: "none", line: "none", title: "#14202b", icon: "#7a2611", text: "#14202b", soft: "#445160",
      tiles: {
        yellow: { fill: "#8cc3f2", text: "#14202b" },
        coral: { fill: "#e2703f", text: "#14202b" },
        pink: { fill: "#f4d7b0", text: "#7a2611" },
        green: { fill: "#5a6b3c", text: "#fbf8e6" },
        plain: { fill: "#eceeef", text: "#14202b" },
      },
    },
    dark: {
      bg: "none", line: "none", title: "#e9f0f6", icon: "#f0895a", text: "#e9f0f6", soft: "#a3b1be",
      tiles: {
        yellow: { fill: "#8cc3f2", text: "#14202b" },
        coral: { fill: "#44200f", text: "#f59a6c" },
        pink: { fill: "#4a3a24", text: "#f4d7b0" },
        green: { fill: "#2c3a1c", text: "#dfe8bd" },
        plain: { fill: "#1f2c39", text: "#e9f0f6" },
      },
    },
  },
  // Only official colors: Latte for light, Mocha for dark.
  catppuccin: {
    light: {
      bg: "none", line: "none", title: "#4c4f69", icon: "#179299", text: "#4c4f69", soft: "#5c5f77",
      tiles: {
        yellow: { fill: "#8839ef", text: "#eff1f5" },
        coral: { fill: "#fe640b", text: "#11111b" },
        pink: { fill: "#ea76cb", text: "#11111b" },
        green: { fill: "#179299", text: "#11111b" },
        plain: { fill: "#e6e9ef", text: "#4c4f69" },
      },
    },
    dark: {
      bg: "none", line: "none", title: "#cdd6f4", icon: "#a6e3a1", text: "#cdd6f4", soft: "#bac2de",
      tiles: {
        yellow: { fill: "#cba6f7", text: "#11111b" },
        coral: { fill: "#313244", text: "#fab387" },
        pink: { fill: "#45475a", text: "#f5c2e7" },
        green: { fill: "#313244", text: "#a6e3a1" },
        plain: { fill: "#313244", text: "#cdd6f4" },
      },
    },
  },
} satisfies Record<string, Record<Mode, Theme>>;

export type PaletteName = keyof typeof palettes;

export const themes: Record<DesignName, Record<Mode, Theme>> = {
  blocks: palettes.sunflower,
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
export const paletteNames = Object.keys(palettes) as PaletteName[];

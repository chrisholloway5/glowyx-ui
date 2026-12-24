import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-pixelify-sans",
  title: "Pixelify Sans",
  description: "Pixel letters that stay readable in the headings of games and retro pages.",
  category: "typography",
  keywords: ["pixel font", "8-bit", "game", "retro"],
  font: {
    family: "Pixelify Sans",
    import: "Pixelify_Sans",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource-variable/pixelify-sans",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Pixelify+Sans",
  },
  about: {
    class: "display",
    scripts: ["Latin", "Cyrillic"],
    axes: [
      {
        tag: "wght",
        min: 400,
        max: 700,
        default: 400,
      },
    ],
    latinKb: 12,
    suits: "games, retro pages and fun labels",
    goesWith: [
      {
        font: "font-space-mono",
        for: "small text",
      },
    ],
    copyright:
      "Copyright 2021 The Pixelify Sans Project Authors (https://github.com/eifetx/Pixelify-Sans)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/pixelifysans/OFL.txt",
  },
} as const satisfies Item;

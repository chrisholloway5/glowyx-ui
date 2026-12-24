import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-dm-sans",
  title: "DM Sans",
  description: "A low-contrast geometric sans, drawn for small text as well as headings.",
  category: "typography",
  keywords: ["product font", "geometric sans", "landing page", "google sans alternative"],
  font: {
    family: "DM Sans",
    import: "DM_Sans",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource-variable/dm-sans",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/DM+Sans",
  },
  about: {
    class: "sans",
    scripts: ["Latin"],
    axes: [
      {
        tag: "opsz",
        min: 9,
        max: 40,
        default: 14,
      },
      {
        tag: "wght",
        min: 100,
        max: 1000,
        default: 400,
      },
    ],
    axesCss: "opsz.css",
    italic: true,
    latinKb: 36,
    suits: "product pages, cards and short texts",
    goesWith: [
      {
        font: "font-dm-serif-display",
        for: "headings",
      },
    ],
    copyright:
      "Copyright 2014 The DM Sans Project Authors (https://github.com/googlefonts/dm-fonts)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/dmsans/OFL.txt",
  },
} as const satisfies Item;

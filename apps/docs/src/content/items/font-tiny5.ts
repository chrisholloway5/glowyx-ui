import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-tiny5",
  title: "Tiny5",
  description: "Five-pixel letters whose pixels can turn round, bleed or go astray.",
  category: "typography",
  keywords: ["pixel font", "calculator", "gadget", "cyrillic", "greek"],
  font: {
    family: "Tiny5",
    import: "Tiny5",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource-variable/tiny5",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Tiny5",
  },
  about: {
    class: "display",
    scripts: ["Latin", "Armenian", "Cyrillic", "Greek", "Vietnamese"],
    axes: [
      {
        tag: "BLED",
        min: 0,
        max: 100,
        default: 0,
      },
      {
        tag: "JITT",
        min: 0,
        max: 100,
        default: 0,
      },
      {
        tag: "ROND",
        min: 0,
        max: 100,
        default: 0,
      },
      {
        tag: "wdth",
        min: 50,
        max: 200,
        default: 100,
      },
      {
        tag: "wght",
        min: 100,
        max: 900,
        default: 400,
      },
    ],
    axesCss: "full.css",
    italic: true,
    latinKb: 4,
    suits: "gadgets, toy interfaces and small counters",
    goesWith: [
      {
        font: "font-space-mono",
        for: "text",
      },
      {
        font: "font-doto",
        for: "figures",
      },
    ],
    copyright:
      "Copyright 2022-2024 The Tiny5 Project Authors (https://github.com/Gissio/font_tiny5)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/tiny5/OFL.txt",
  },
} as const satisfies Item;

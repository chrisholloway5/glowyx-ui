import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-noto-serif-display",
  title: "Noto Serif Display",
  description: "A high-contrast Noto for big titles in Latin, Greek and Cyrillic.",
  category: "typography",
  keywords: ["noto", "didone", "greek", "cyrillic", "multilingual"],
  font: {
    family: "Noto Serif Display",
    import: "Noto_Serif_Display",
    variable: "--font-heading",
    fallback: "ui-serif, Georgia, serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource-variable/noto-serif-display",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Noto+Serif+Display",
  },
  about: {
    class: "serif",
    scripts: ["Latin", "Cyrillic", "Greek", "Vietnamese"],
    axes: [
      {
        tag: "wdth",
        min: 62.5,
        max: 100,
        default: 100,
      },
      {
        tag: "wght",
        min: 100,
        max: 900,
        default: 400,
      },
    ],
    axesCss: "wdth.css",
    italic: true,
    latinKb: 42,
    suits: "large titles on sites in many languages",
    goesWith: [
      {
        font: "font-noto-serif",
        for: "reading",
      },
      {
        font: "font-noto-sans",
        for: "the interface",
      },
    ],
    copyright: "Copyright 2012 Google Inc. All Rights Reserved.",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/notoserifdisplay/OFL.txt",
  },
} as const satisfies Item;

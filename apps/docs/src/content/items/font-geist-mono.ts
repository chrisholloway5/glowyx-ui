import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-geist-mono",
  title: "Geist Mono",
  description: "A precise fixed-width partner to Geist, for code, figures and small labels.",
  category: "typography",
  keywords: ["vercel", "code font", "numbers", "labels"],
  font: {
    family: "Geist Mono",
    import: "Geist_Mono",
    variable: "--font-mono",
    fallback: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
    selector: "code, kbd, pre, samp",
    dependency: "@fontsource-variable/geist-mono",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Geist+Mono",
  },
  about: {
    class: "mono",
    scripts: ["Latin", "Cyrillic", "Vietnamese"],
    axes: [
      {
        tag: "wght",
        min: 100,
        max: 900,
        default: 400,
      },
    ],
    italic: true,
    latinKb: 23,
    suits: "code, figures and small labels",
    goesWith: [
      {
        font: "font-geist",
        for: "the interface",
      },
    ],
    copyright:
      "Copyright 2024 The Geist Project Authors (https://github.com/vercel/geist-font.git)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/geistmono/OFL.txt",
  },
} as const satisfies Item;

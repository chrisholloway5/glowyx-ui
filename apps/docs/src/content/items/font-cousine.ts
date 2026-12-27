import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-cousine",
  title: "Cousine",
  description: "A mono with the exact widths of Courier New, but with sturdier strokes.",
  category: "typography",
  keywords: ["courier new alternative", "metric compatible", "liberation mono", "hebrew"],
  font: {
    family: "Cousine",
    import: "Cousine",
    variable: "--font-mono",
    fallback: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
    selector: "code, kbd, pre, samp",
    dependency: "@fontsource/cousine",
    weights: ["400", "700"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Cousine",
  },
  about: {
    class: "mono",
    scripts: ["Latin", "Cyrillic", "Greek", "Hebrew", "Vietnamese"],
    italic: true,
    latinKb: 15,
    suits: "documents and forms first set in Courier New",
    goesWith: [
      {
        font: "font-arimo",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2026 The Cousine Project Authors (https://github.com/googlefonts/cousine)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/cousine/OFL.txt",
  },
} as const satisfies Item;

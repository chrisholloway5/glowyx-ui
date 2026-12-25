import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-dm-mono",
  title: "DM Mono",
  description: "The quiet fixed-width partner to DM Sans, in regular and medium.",
  category: "typography",
  keywords: ["dm sans", "code font", "labels", "prices"],
  font: {
    family: "DM Mono",
    import: "DM_Mono",
    variable: "--font-mono",
    fallback: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
    selector: "code, kbd, pre, samp",
    dependency: "@fontsource/dm-mono",
    weights: ["400", "500"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/DM+Mono",
  },
  about: {
    class: "mono",
    scripts: ["Latin"],
    italic: true,
    latinKb: 14,
    suits: "prices, dates and labels beside DM Sans",
    goesWith: [
      {
        font: "font-dm-sans",
        for: "text",
      },
      {
        font: "font-dm-serif-display",
        for: "headings",
      },
    ],
    copyright:
      "Copyright 2020 The DM Mono Project Authors (https://www.github.com/googlefonts/dm-mono)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/dmmono/OFL.txt",
  },
} as const satisfies Item;

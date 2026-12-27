import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-sometype-mono",
  title: "Sometype Mono",
  description: "A clear, wide mono from a Japanese studio, for code and columns.",
  category: "typography",
  keywords: ["code font", "tables", "columns", "clear"],
  font: {
    family: "Sometype Mono",
    import: "Sometype_Mono",
    variable: "--font-mono",
    fallback: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
    selector: "code, kbd, pre, samp",
    dependency: "@fontsource-variable/sometype-mono",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Sometype+Mono",
  },
  about: {
    class: "mono",
    scripts: ["Latin"],
    axes: [
      {
        tag: "wght",
        min: 400,
        max: 700,
        default: 400,
      },
    ],
    italic: true,
    latinKb: 15,
    suits: "terminals, price lists and documentation",
    goesWith: [
      {
        font: "font-work-sans",
        for: "text",
      },
      {
        font: "font-inter",
        for: "the interface",
      },
    ],
    copyright:
      "Copyright 2018 The Sometype Mono Project Authors (https://github.com/googlefonts/sometype-mono)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/sometypemono/OFL.txt",
  },
} as const satisfies Item;

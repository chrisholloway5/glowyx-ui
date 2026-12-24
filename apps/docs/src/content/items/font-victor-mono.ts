import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-victor-mono",
  title: "Victor Mono",
  description: "A slim code font whose italics join up like handwriting.",
  category: "typography",
  keywords: ["code font", "cursive italic", "ligatures", "programming"],
  font: {
    family: "Victor Mono",
    import: "Victor_Mono",
    variable: "--font-mono",
    fallback: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
    selector: "code, kbd, pre, samp",
    dependency: "@fontsource-variable/victor-mono",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Victor+Mono",
  },
  about: {
    class: "mono",
    scripts: ["Latin", "Cyrillic", "Greek", "Vietnamese"],
    axes: [
      {
        tag: "wght",
        min: 100,
        max: 700,
        default: 400,
      },
    ],
    italic: true,
    latinKb: 23,
    suits: "code whose comments should stand out in italics",
    goesWith: [
      {
        font: "font-inter",
        for: "the interface",
      },
      {
        font: "font-geist",
        for: "the interface",
      },
    ],
    copyright:
      "Copyright 2023 The Victor Mono Project Authors (https://github.com/rubjo/victor-mono-font)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/victormono/OFL.txt",
  },
} as const satisfies Item;

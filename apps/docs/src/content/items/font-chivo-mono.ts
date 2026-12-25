import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-chivo-mono",
  title: "Chivo Mono",
  description: "A solid grotesque on a fixed width, from hairline to black.",
  category: "typography",
  keywords: ["grotesque", "code font", "figures", "headline"],
  font: {
    family: "Chivo Mono",
    import: "Chivo_Mono",
    variable: "--font-mono",
    fallback: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
    selector: "code, kbd, pre, samp",
    dependency: "@fontsource-variable/chivo-mono",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Chivo+Mono",
  },
  about: {
    class: "mono",
    scripts: ["Latin", "Vietnamese"],
    axes: [
      {
        tag: "wght",
        min: 100,
        max: 900,
        default: 400,
      },
    ],
    italic: true,
    latinKb: 27,
    suits: "figures, tables and heavy technical titles",
    goesWith: [
      {
        font: "font-chivo",
        for: "text",
      },
    ],
    copyright: "Copyright 2019 The Chivo Project Authors (https://github.com/Omnibus-Type/Chivo)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/chivomono/OFL.txt",
  },
} as const satisfies Item;

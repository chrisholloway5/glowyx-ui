import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-roboto-mono",
  title: "Roboto Mono",
  description: "The fixed-width member of the Roboto family, for code and columns of figures.",
  category: "typography",
  keywords: ["code font", "android", "material design", "tables"],
  font: {
    family: "Roboto Mono",
    import: "Roboto_Mono",
    variable: "--font-mono",
    fallback: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
    selector: "code, kbd, pre, samp",
    dependency: "@fontsource-variable/roboto-mono",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Roboto+Mono",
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
    latinKb: 33,
    suits: "code and tables of figures",
    goesWith: [
      {
        font: "font-roboto",
        for: "the interface",
      },
    ],
    copyright:
      "Copyright 2015 The Roboto Mono Project Authors (https://github.com/googlefonts/robotomono)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/robotomono/OFL.txt",
  },
} as const satisfies Item;

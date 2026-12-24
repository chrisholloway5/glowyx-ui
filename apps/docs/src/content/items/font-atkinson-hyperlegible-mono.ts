import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-atkinson-hyperlegible-mono",
  title: "Atkinson Hyperlegible Mono",
  description: "Fixed-width signs that are hard to mix up, for codes people read and type.",
  category: "typography",
  keywords: ["accessible font", "serial number", "one-time code", "code font"],
  font: {
    family: "Atkinson Hyperlegible Mono",
    import: "Atkinson_Hyperlegible_Mono",
    variable: "--font-mono",
    fallback: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
    selector: "code, kbd, pre, samp",
    dependency: "@fontsource-variable/atkinson-hyperlegible-mono",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Atkinson+Hyperlegible+Mono",
  },
  about: {
    class: "mono",
    scripts: ["Latin"],
    axes: [
      {
        tag: "wght",
        min: 200,
        max: 800,
        default: 400,
      },
    ],
    italic: true,
    latinKb: 17,
    suits: "serial numbers, one-time codes and code",
    goesWith: [
      {
        font: "font-atkinson-hyperlegible-next",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2020-2024 The Atkinson Hyperlegible Mono Project Authors (https://github.com/googlefonts/atkinson-hyperlegible-next-mono)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/atkinsonhyperlegiblemono/OFL.txt",
  },
} as const satisfies Item;

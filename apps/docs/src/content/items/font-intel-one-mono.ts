import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-intel-one-mono",
  title: "Intel One Mono",
  description: "A code font drawn with and for developers who see poorly.",
  category: "typography",
  keywords: ["intel", "low vision", "accessible font", "code font"],
  font: {
    family: "Intel One Mono",
    import: "Intel_One_Mono",
    variable: "--font-mono",
    fallback: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
    selector: "code, kbd, pre, samp",
    dependency: "@fontsource-variable/intel-one-mono",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Intel+One+Mono",
  },
  about: {
    class: "mono",
    scripts: ["Latin", "Vietnamese"],
    axes: [
      {
        tag: "wght",
        min: 300,
        max: 700,
        default: 400,
      },
    ],
    italic: true,
    latinKb: 20,
    suits: "code and terminals for tired or weak eyes",
    goesWith: [
      {
        font: "font-atkinson-hyperlegible-next",
        for: "text",
      },
      {
        font: "font-inter",
        for: "the interface",
      },
    ],
    copyright:
      "Copyright 2023-2024 The Intel One Mono Project Authors (https://github.com/googlefonts/intel-one-mono), with Reserved Font Name 'Intel'",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/intelonemono/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;

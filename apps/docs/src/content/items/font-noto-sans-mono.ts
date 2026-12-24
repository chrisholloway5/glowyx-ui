import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-noto-sans-mono",
  title: "Noto Sans Mono",
  description: "A plain code font that also covers Greek, Cyrillic and Vietnamese.",
  category: "typography",
  keywords: ["multilingual code font", "greek", "cyrillic", "tables"],
  font: {
    family: "Noto Sans Mono",
    import: "Noto_Sans_Mono",
    variable: "--font-mono",
    fallback: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
    selector: "code, kbd, pre, samp",
    dependency: "@fontsource-variable/noto-sans-mono",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Noto+Sans+Mono",
  },
  about: {
    class: "mono",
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
    latinKb: 32,
    suits: "code and tables in Greek, Cyrillic and Vietnamese",
    goesWith: [
      {
        font: "font-noto-sans",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2022 The Noto Project Authors (https://github.com/notofonts/latin-greek-cyrillic)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/notosansmono/OFL.txt",
  },
} as const satisfies Item;

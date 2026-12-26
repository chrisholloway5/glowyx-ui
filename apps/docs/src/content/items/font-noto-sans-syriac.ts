import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-noto-sans-syriac",
  title: "Noto Sans Syriac",
  description: "The old Estrangela form of Syriac, without contrast, in nine weights.",
  category: "typography",
  keywords: ["syriac font", "assyrian", "aramaic", "estrangela", "rtl"],
  font: {
    family: "Noto Sans Syriac",
    import: "Noto_Sans_Syriac",
    variable: "--font-syriac",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector:
      '[lang|="syr"], [lang|="aii"], [lang|="syr"] :is(h1, h2, h3, h4, h5, h6), [lang|="aii"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/noto-sans-syriac",
    subsets: ["syriac", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Noto+Sans+Syriac",
  },
  about: {
    class: "sans",
    scripts: ["Syriac", "Latin"],
    languages: ["syr", "aii"],
    axes: [
      {
        tag: "wght",
        min: 100,
        max: 900,
        default: 400,
      },
    ],
    latinKb: 25,
    suits: "texts in Syriac and Assyrian",
    goesWith: [
      {
        font: "font-noto-sans",
        for: "Latin letters",
      },
      {
        font: "font-noto-serif",
        for: "reading in English",
      },
    ],
    copyright: "Copyright 2022 The Noto Project Authors (https://github.com/notofonts/syriac)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/notosanssyriac/OFL.txt",
  },
} as const satisfies Item;

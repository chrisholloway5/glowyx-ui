import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-noto-kufi-arabic",
  title: "Noto Kufi Arabic",
  description: "An angular kufi for headings, menus and buttons in Arabic.",
  category: "typography",
  keywords: ["arabic font", "kufi", "headings", "menu", "rtl"],
  font: {
    family: "Noto Kufi Arabic",
    import: "Noto_Kufi_Arabic",
    variable: "--font-arabic",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector:
      '[lang|="ar"], [lang|="fa"], [lang|="ur"], [lang|="ps"], [lang|="ckb"], [lang|="ar"] :is(h1, h2, h3, h4, h5, h6), [lang|="fa"] :is(h1, h2, h3, h4, h5, h6), [lang|="ur"] :is(h1, h2, h3, h4, h5, h6), [lang|="ps"] :is(h1, h2, h3, h4, h5, h6), [lang|="ckb"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/noto-kufi-arabic",
    subsets: ["arabic", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Noto+Kufi+Arabic",
  },
  about: {
    class: "sans",
    scripts: ["Arabic", "Latin"],
    languages: ["ar", "fa", "ur", "ps", "ckb"],
    axes: [
      {
        tag: "wght",
        min: 100,
        max: 900,
        default: 400,
      },
    ],
    latinKb: 30,
    suits: "headings and controls in Arabic",
    goesWith: [
      {
        font: "font-noto-sans",
        for: "Latin letters",
      },
      {
        font: "font-noto-sans-arabic",
        for: "text",
      },
    ],
    copyright: "Copyright 2022 The Noto Project Authors (https://github.com/notofonts/arabic)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/notokufiarabic/OFL.txt",
  },
} as const satisfies Item;

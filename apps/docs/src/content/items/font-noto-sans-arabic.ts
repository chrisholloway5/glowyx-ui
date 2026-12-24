import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-noto-sans-arabic",
  title: "Noto Sans Arabic",
  description: "A sans for interfaces in Arabic, Persian, Urdu, Pashto and Kurdish.",
  category: "typography",
  keywords: ["arabic font", "persian", "urdu", "rtl"],
  font: {
    family: "Noto Sans Arabic",
    import: "Noto_Sans_Arabic",
    variable: "--font-arabic",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector:
      '[lang|="ar"], [lang|="fa"], [lang|="ur"], [lang|="ps"], [lang|="ckb"], [lang|="ar"] :is(h1, h2, h3, h4, h5, h6), [lang|="fa"] :is(h1, h2, h3, h4, h5, h6), [lang|="ur"] :is(h1, h2, h3, h4, h5, h6), [lang|="ps"] :is(h1, h2, h3, h4, h5, h6), [lang|="ckb"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/noto-sans-arabic",
    subsets: ["arabic", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Noto+Sans+Arabic",
  },
  about: {
    class: "sans",
    scripts: ["Arabic", "Latin"],
    languages: ["ar", "fa", "ur", "ps", "ckb"],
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
    latinKb: 31,
    suits: "interfaces in Arabic, Persian and Urdu",
    goesWith: [
      {
        font: "font-noto-sans",
        for: "Latin letters",
      },
      {
        font: "font-inter",
        for: "Latin letters",
      },
    ],
    copyright: "Copyright 2022 The Noto Project Authors (https://github.com/notofonts/arabic)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/notosansarabic/OFL.txt",
  },
} as const satisfies Item;

import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-readex-pro",
  title: "Readex Pro",
  description: "Lexend carried over to Arabic, with wide spacing for easier reading.",
  category: "typography",
  keywords: ["arabic font", "lexend", "legibility", "learning", "rtl"],
  font: {
    family: "Readex Pro",
    import: "Readex_Pro",
    variable: "--font-arabic",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="ar"], [lang|="ar"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/readex-pro",
    subsets: ["arabic", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Readex+Pro",
  },
  about: {
    class: "sans",
    scripts: ["Arabic", "Latin", "Vietnamese"],
    languages: ["ar"],
    axes: [
      {
        tag: "HEXP",
        min: 0,
        max: 100,
        default: 0,
      },
      {
        tag: "wght",
        min: 160,
        max: 700,
        default: 400,
      },
    ],
    axesCss: "hexp.css",
    latinKb: 31,
    suits: "learning, first readers and apps in Arabic",
    goesWith: [
      {
        font: "font-lexend",
        for: "Latin letters",
      },
      {
        font: "font-noto-naskh-arabic",
        for: "long texts",
      },
    ],
    copyright:
      "Copyright 2018 The Readex Pro Project Authors (https://github.com/ThomasJockin/readexpro), with Reserved Font Name “RevReading Lexend”.",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/readexpro/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;

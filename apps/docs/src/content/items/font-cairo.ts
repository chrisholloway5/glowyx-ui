import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-cairo",
  title: "Cairo",
  description: "A modern Arabic sans for headings and brands, with Latin that fits beside it.",
  category: "typography",
  keywords: ["arabic font", "kufi", "headings", "rtl"],
  font: {
    family: "Cairo",
    import: "Cairo",
    variable: "--font-arabic",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="ar"], [lang|="ar"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/cairo",
    subsets: ["arabic", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Cairo",
  },
  about: {
    class: "sans",
    scripts: ["Arabic", "Latin"],
    languages: ["ar"],
    axes: [
      {
        tag: "slnt",
        min: -11,
        max: 11,
        default: 0,
      },
      {
        tag: "wght",
        min: 200,
        max: 1000,
        default: 400,
      },
    ],
    axesCss: "slnt.css",
    latinKb: 34,
    suits: "headings and brands in Arabic",
    goesWith: [
      {
        font: "font-noto-naskh-arabic",
        for: "reading",
      },
    ],
    copyright: "Copyright 2009 The Cairo Project Authors (https://github.com/Gue3bara/Cairo)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/cairo/OFL.txt",
  },
} as const satisfies Item;

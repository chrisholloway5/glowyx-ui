import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-vazirmatn",
  title: "Vazirmatn",
  description: "A Persian and Arabic sans for screens, with Latin letters included.",
  category: "typography",
  keywords: ["persian font", "farsi", "vazir", "arabic", "rtl"],
  font: {
    family: "Vazirmatn",
    import: "Vazirmatn",
    variable: "--font-arabic",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector:
      '[lang|="fa"], [lang|="ar"], [lang|="fa"] :is(h1, h2, h3, h4, h5, h6), [lang|="ar"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/vazirmatn",
    subsets: ["arabic", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Vazirmatn",
  },
  about: {
    class: "sans",
    scripts: ["Arabic", "Latin"],
    languages: ["fa", "ar"],
    axes: [
      {
        tag: "wght",
        min: 100,
        max: 900,
        default: 400,
      },
    ],
    latinKb: 34,
    suits: "interfaces and texts in Persian",
    goesWith: [
      {
        font: "font-roboto",
        for: "Latin letters",
      },
    ],
    copyright:
      "Copyright 2015 The Vazirmatn Project Authors (https://github.com/rastikerdar/vazirmatn)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/vazirmatn/OFL.txt",
  },
} as const satisfies Item;

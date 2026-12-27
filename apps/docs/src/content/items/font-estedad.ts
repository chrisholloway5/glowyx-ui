import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-estedad",
  title: "Estedad",
  description: "A Persian-made Arabic sans whose letters keep an even, open flow.",
  category: "typography",
  keywords: ["persian font", "farsi", "arabic", "app", "rtl"],
  font: {
    family: "Estedad",
    import: "Estedad",
    variable: "--font-arabic",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector:
      '[lang|="fa"], [lang|="ar"], [lang|="fa"] :is(h1, h2, h3, h4, h5, h6), [lang|="ar"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/estedad",
    subsets: ["arabic", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Estedad",
  },
  about: {
    class: "sans",
    scripts: ["Arabic", "Latin", "Vietnamese"],
    languages: ["fa", "ar"],
    axes: [
      {
        tag: "wght",
        min: 100,
        max: 900,
        default: 400,
      },
    ],
    latinKb: 28,
    suits: "sites and apps in Persian and Arabic",
    goesWith: [
      {
        font: "font-vazirmatn",
        for: "dense tables",
      },
      {
        font: "font-noto-naskh-arabic",
        for: "reading",
      },
    ],
    copyright:
      "Copyright 2022 The Estedad Project Authors (https://github.com/aminabedi68/Estedad)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/estedad/OFL.txt",
  },
} as const satisfies Item;

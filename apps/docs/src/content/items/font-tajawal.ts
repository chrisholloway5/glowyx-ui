import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-tajawal",
  title: "Tajawal",
  description: "A low-contrast Arabic sans with open counters, matched to a plain Latin.",
  category: "typography",
  keywords: ["arabic font", "geometric", "app", "body text", "rtl"],
  font: {
    family: "Tajawal",
    import: "Tajawal",
    variable: "--font-arabic",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="ar"], [lang|="ar"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/tajawal",
    weights: ["400", "500", "700"],
    subsets: ["arabic", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Tajawal",
  },
  about: {
    class: "sans",
    scripts: ["Arabic", "Latin"],
    languages: ["ar"],
    latinKb: 10,
    suits: "apps, shops and texts in Arabic",
    goesWith: [
      {
        font: "font-cairo",
        for: "headings",
      },
      {
        font: "font-noto-naskh-arabic",
        for: "reading",
      },
    ],
    copyright: "Copyright 2018 Boutros International. (http://www.boutrosfonts.com)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/tajawal/OFL.txt",
  },
} as const satisfies Item;

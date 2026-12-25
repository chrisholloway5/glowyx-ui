import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-changa",
  title: "Changa",
  description: "A squared Arabic and Latin sans with short stems, for tight headings.",
  category: "typography",
  keywords: ["arabic font", "squared", "compact", "sport", "rtl"],
  font: {
    family: "Changa",
    import: "Changa",
    variable: "--font-arabic",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="ar"], [lang|="ar"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/changa",
    subsets: ["arabic", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Changa",
  },
  about: {
    class: "sans",
    scripts: ["Arabic", "Latin"],
    languages: ["ar"],
    axes: [
      {
        tag: "wght",
        min: 200,
        max: 800,
        default: 400,
      },
    ],
    latinKb: 22,
    suits: "sport, news and technology in Arabic",
    goesWith: [
      {
        font: "font-almarai",
        for: "text",
      },
      {
        font: "font-tajawal",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2018 The Changa Project Authors (https://github.com/googlefonts/changa-vf)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/changa/OFL.txt",
  },
} as const satisfies Item;

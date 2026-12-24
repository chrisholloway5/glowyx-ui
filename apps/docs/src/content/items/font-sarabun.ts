import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-sarabun",
  title: "Sarabun",
  description: "A Thai face in the manner of official documents, for forms and letters.",
  category: "typography",
  keywords: ["thai font", "government", "documents", "thailand"],
  font: {
    family: "Sarabun",
    import: "Sarabun",
    variable: "--font-thai",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="th"], [lang|="th"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/sarabun",
    weights: ["400", "500", "600", "700"],
    subsets: ["thai", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Sarabun",
  },
  about: {
    class: "sans",
    scripts: ["Thai", "Latin", "Vietnamese"],
    languages: ["th"],
    italic: true,
    latinKb: 11,
    suits: "forms, letters and services in Thai",
    goesWith: [
      {
        font: "font-kanit",
        for: "headings",
      },
    ],
    copyright:
      "Copyright 2018 The Sarabun Project Authors (https://github.com/cadsondemak/Sarabun)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/sarabun/OFL.txt",
  },
} as const satisfies Item;

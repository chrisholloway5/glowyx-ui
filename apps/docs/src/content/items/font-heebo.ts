import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-heebo",
  title: "Heebo",
  description: "Roboto's Latin with Hebrew letters to match, for apps in both.",
  category: "typography",
  keywords: ["hebrew font", "roboto", "israel", "rtl"],
  font: {
    family: "Heebo",
    import: "Heebo",
    variable: "--font-hebrew",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="he"], [lang|="he"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/heebo",
    subsets: ["hebrew", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Heebo",
  },
  about: {
    class: "sans",
    scripts: ["Hebrew", "Latin"],
    languages: ["he"],
    axes: [
      {
        tag: "wght",
        min: 100,
        max: 900,
        default: 400,
      },
    ],
    latinKb: 30,
    suits: "apps and sites in Hebrew and English",
    goesWith: [
      {
        font: "font-frank-ruhl-libre",
        for: "reading",
      },
    ],
    copyright: "Copyright 2014 The Heebo Project Authors (https://github.com/OdedEzer/heebo)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/heebo/OFL.txt",
  },
} as const satisfies Item;

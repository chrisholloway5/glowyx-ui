import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-abhaya-libre",
  title: "Abhaya Libre",
  description: "The open version of Sri Lanka's best-known Sinhala book face.",
  category: "typography",
  keywords: ["sinhala font", "sri lanka", "book", "newspaper"],
  font: {
    family: "Abhaya Libre",
    import: "Abhaya_Libre",
    variable: "--font-sinhala",
    fallback: "ui-serif, Georgia, serif",
    selector: '[lang|="si"], [lang|="si"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/abhaya-libre",
    weights: ["400", "500", "600", "700"],
    subsets: ["sinhala", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Abhaya+Libre",
  },
  about: {
    class: "serif",
    scripts: ["Sinhala", "Latin"],
    languages: ["si"],
    latinKb: 21,
    suits: "books, news and schools in Sinhala",
    goesWith: [
      {
        font: "font-yaldevi",
        for: "headings",
      },
      {
        font: "font-noto-sans-sinhala",
        for: "the interface",
      },
    ],
    copyright:
      "Copyright (c) 2013-2016 Abhaya Libre Project Authors (https://github.com/mooniak/abhaya-libre-font).",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/abhayalibre/OFL.txt",
  },
} as const satisfies Item;

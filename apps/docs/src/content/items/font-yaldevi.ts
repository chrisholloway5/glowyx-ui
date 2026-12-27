import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-yaldevi",
  title: "Yaldevi",
  description: "A narrow Sinhala sans that gets more words into a title.",
  category: "typography",
  keywords: ["sinhala font", "sri lanka", "narrow", "headline"],
  font: {
    family: "Yaldevi",
    import: "Yaldevi",
    variable: "--font-sinhala",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="si"], [lang|="si"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/yaldevi",
    subsets: ["sinhala", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Yaldevi",
  },
  about: {
    class: "sans",
    scripts: ["Sinhala", "Latin"],
    languages: ["si"],
    axes: [
      {
        tag: "wght",
        min: 200,
        max: 700,
        default: 400,
      },
    ],
    latinKb: 21,
    suits: "titles, menus and short texts in Sinhala",
    goesWith: [
      {
        font: "font-abhaya-libre",
        for: "reading",
      },
      {
        font: "font-noto-sans-sinhala",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2021 The Yaldevi Project Authors (https://github.com/mooniak/yaldevi-font)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/yaldevi/OFL.txt",
  },
} as const satisfies Item;

import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-miriam-libre",
  title: "Miriam Libre",
  description: "A Hebrew sans of even strokes, after the Miriam type of 1908.",
  category: "typography",
  keywords: ["hebrew font", "miriam", "monoline", "israel", "rtl"],
  font: {
    family: "Miriam Libre",
    import: "Miriam_Libre",
    variable: "--font-hebrew",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="he"], [lang|="he"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/miriam-libre",
    subsets: ["hebrew", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Miriam+Libre",
  },
  about: {
    class: "sans",
    scripts: ["Hebrew", "Latin"],
    languages: ["he"],
    axes: [
      {
        tag: "wght",
        min: 400,
        max: 700,
        default: 400,
      },
    ],
    latinKb: 26,
    suits: "short Hebrew texts, labels and headings",
    goesWith: [
      {
        font: "font-work-sans",
        for: "Latin letters",
      },
      {
        font: "font-david-libre",
        for: "reading",
      },
    ],
    copyright:
      "Copyright 2023 The Miriam Libre Project Authors (https://github.com/simoncozens/Miriam-Libre/)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/miriamlibre/OFL.txt",
  },
} as const satisfies Item;

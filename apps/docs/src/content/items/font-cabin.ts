import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-cabin",
  title: "Cabin",
  description: "A humanist sans in the English line of Edward Johnston and Eric Gill.",
  category: "typography",
  keywords: ["gill sans alternative", "humanist sans", "english", "book cover"],
  font: {
    family: "Cabin",
    import: "Cabin",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource-variable/cabin",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Cabin",
  },
  about: {
    class: "sans",
    scripts: ["Latin", "Vietnamese"],
    axes: [
      {
        tag: "wdth",
        min: 75,
        max: 100,
        default: 100,
      },
      {
        tag: "wght",
        min: 400,
        max: 700,
        default: 400,
      },
    ],
    axesCss: "wdth.css",
    italic: true,
    latinKb: 27,
    suits: "books, schools and cultural sites",
    goesWith: [
      {
        font: "font-eb-garamond",
        for: "headings",
      },
      {
        font: "font-lora",
        for: "reading",
      },
    ],
    copyright: "Copyright 2018 The Cabin Project Authors (https://github.com/impallari/Cabin.git)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/cabin/OFL.txt",
  },
} as const satisfies Item;

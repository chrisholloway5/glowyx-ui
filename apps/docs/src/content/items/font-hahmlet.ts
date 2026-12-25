import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-hahmlet",
  title: "Hahmlet",
  description: "A sharp Korean serif after a 1940s film poster of Hamlet.",
  category: "typography",
  keywords: ["korean font", "hangul", "film poster", "quirky serif"],
  font: {
    family: "Hahmlet",
    import: "Hahmlet",
    variable: "--font-korean",
    fallback: "ui-serif, Georgia, serif",
    selector: '[lang|="ko"], [lang|="ko"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/hahmlet",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Hahmlet",
  },
  about: {
    class: "serif",
    scripts: ["Korean", "Latin", "Vietnamese"],
    languages: ["ko"],
    axes: [
      {
        tag: "wght",
        min: 100,
        max: 900,
        default: 400,
      },
    ],
    latinKb: 47,
    sliced: true,
    suits: "culture, film and strong titles in Korean",
    goesWith: [
      {
        font: "font-gothic-a1",
        for: "text",
      },
      {
        font: "font-nanum-gothic",
        for: "text",
      },
    ],
    copyright: "Copyright 2020 The Hahmlet Project Authors (https://github.com/hyper-type/hahmlet)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/hahmlet/OFL.txt",
  },
} as const satisfies Item;

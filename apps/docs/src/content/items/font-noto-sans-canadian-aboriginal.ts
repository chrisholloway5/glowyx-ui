import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-noto-sans-canadian-aboriginal",
  title: "Noto Sans Canadian Aboriginal",
  description: "A sans for the syllabics of Inuktitut, Cree and Ojibwe, in nine weights.",
  category: "typography",
  keywords: ["inuktitut font", "cree", "ojibwe", "syllabics", "canada"],
  font: {
    family: "Noto Sans Canadian Aboriginal",
    import: "Noto_Sans_Canadian_Aboriginal",
    variable: "--font-canadian-syllabics",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector:
      '[lang|="iu"], [lang|="cr"], [lang|="oj"], [lang|="iu"] :is(h1, h2, h3, h4, h5, h6), [lang|="cr"] :is(h1, h2, h3, h4, h5, h6), [lang|="oj"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/noto-sans-canadian-aboriginal",
    subsets: ["canadian-aboriginal", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Noto+Sans+Canadian+Aboriginal",
  },
  about: {
    class: "sans",
    scripts: ["Canadian syllabics", "Latin"],
    languages: ["iu", "cr", "oj"],
    axes: [
      {
        tag: "wght",
        min: 100,
        max: 900,
        default: 400,
      },
    ],
    latinKb: 25,
    suits: "texts in Inuktitut, Cree and Ojibwe",
    goesWith: [
      {
        font: "font-radio-canada",
        for: "Latin letters",
      },
      {
        font: "font-noto-sans",
        for: "Latin letters",
      },
    ],
    copyright:
      "Copyright 2022 The Noto Project Authors (https://github.com/notofonts/canadian-aboriginal)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/notosanscanadianaboriginal/OFL.txt",
  },
} as const satisfies Item;

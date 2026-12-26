import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-martel",
  title: "Martel",
  description: "A Devanagari text serif with strong contrast, for books and long articles.",
  category: "typography",
  keywords: ["hindi font", "devanagari", "book", "serif"],
  font: {
    family: "Martel",
    import: "Martel",
    variable: "--font-devanagari",
    fallback: "ui-serif, Georgia, serif",
    selector:
      '[lang|="hi"], [lang|="mr"], [lang|="ne"], [lang|="hi"] :is(h1, h2, h3, h4, h5, h6), [lang|="mr"] :is(h1, h2, h3, h4, h5, h6), [lang|="ne"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/martel",
    weights: ["400", "600", "700"],
    subsets: ["devanagari", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Martel",
  },
  about: {
    class: "serif",
    scripts: ["Devanagari", "Latin"],
    languages: ["hi", "mr", "ne"],
    latinKb: 18,
    suits: "literature, essays and magazines in Hindi",
    goesWith: [
      {
        font: "font-hind",
        for: "the interface",
      },
      {
        font: "font-mukta",
        for: "headings",
      },
    ],
    copyright:
      "Copyright (c) 2015 Dan Reynolds. Copyright (c) 2010-2015, Sorkin Type Co (www.sorkintype.com) with Reserved Font Name 'Merriweather'",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/martel/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;

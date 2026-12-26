import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-playfair",
  title: "Playfair",
  description: "The younger Playfair, with an optical-size axis from footnotes to posters.",
  category: "typography",
  keywords: ["playfair display", "optical size", "magazine", "didone"],
  notes: [
    {
      id: "optical-size",
      title: "Optical size",
      text: "The usual stylesheet of its npm package keeps the letters of its smallest size, for footnotes: wider and sturdier than those that Next.js loads. This one has every size, and the browser takes the one that fits the text.",
      code: '@import "@fontsource-variable/playfair/standard.css";',
      lang: "css",
    },
  ],
  font: {
    family: "Playfair",
    import: "Playfair",
    variable: "--font-serif",
    fallback: "ui-serif, Georgia, serif",
    dependency: "@fontsource-variable/playfair",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Playfair",
  },
  about: {
    class: "serif",
    scripts: ["Latin", "Cyrillic", "Vietnamese"],
    axes: [
      {
        tag: "opsz",
        min: 5,
        max: 1200,
        default: 14,
      },
      {
        tag: "wdth",
        min: 87.5,
        max: 112.5,
        default: 100,
      },
      {
        tag: "wght",
        min: 300,
        max: 900,
        default: 400,
      },
    ],
    axesCss: "standard.css",
    italic: true,
    latinKb: 54,
    suits: "magazines that set titles and text in one family",
    goesWith: [
      {
        font: "font-lato",
        for: "captions",
      },
      {
        font: "font-source-sans-3",
        for: "captions",
      },
    ],
    copyright:
      "Copyright 2005 The Playfair Project Authors (https://github.com/googlefonts/Playfair)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/playfair/OFL.txt",
  },
} as const satisfies Item;

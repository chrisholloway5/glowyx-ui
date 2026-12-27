import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-karma",
  title: "Karma",
  description: "A sturdy slab-like serif for reading Hindi and English on a screen.",
  category: "typography",
  keywords: ["hindi font", "devanagari", "slab", "body text"],
  font: {
    family: "Karma",
    import: "Karma",
    variable: "--font-devanagari",
    fallback: "ui-serif, Georgia, serif",
    selector:
      '[lang|="hi"], [lang|="mr"], [lang|="ne"], [lang|="hi"] :is(h1, h2, h3, h4, h5, h6), [lang|="mr"] :is(h1, h2, h3, h4, h5, h6), [lang|="ne"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/karma",
    weights: ["400", "500", "600", "700"],
    subsets: ["devanagari", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Karma",
  },
  about: {
    class: "serif",
    scripts: ["Devanagari", "Latin"],
    languages: ["hi", "mr", "ne"],
    latinKb: 17,
    suits: "articles and blogs in Hindi and English",
    goesWith: [
      {
        font: "font-hind",
        for: "the interface",
      },
      {
        font: "font-rajdhani",
        for: "headings",
      },
    ],
    copyright: "Copyright (c) 2014, Indian Type Foundry (info@indiantypefoundry.com).",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/karma/OFL.txt",
  },
} as const satisfies Item;

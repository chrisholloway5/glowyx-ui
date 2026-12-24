import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-mukta",
  title: "Mukta",
  description: "A friendly sans for Hindi, Marathi and Nepali, with open signs.",
  category: "typography",
  keywords: ["hindi font", "devanagari", "marathi", "nepali"],
  font: {
    family: "Mukta",
    import: "Mukta",
    variable: "--font-devanagari",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector:
      '[lang|="hi"], [lang|="mr"], [lang|="ne"], [lang|="hi"] :is(h1, h2, h3, h4, h5, h6), [lang|="mr"] :is(h1, h2, h3, h4, h5, h6), [lang|="ne"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/mukta",
    weights: ["400", "500", "600", "700"],
    subsets: ["devanagari", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Mukta",
  },
  about: {
    class: "sans",
    scripts: ["Devanagari", "Latin"],
    languages: ["hi", "mr", "ne"],
    latinKb: 20,
    suits: "sites and apps in Hindi",
    goesWith: [
      {
        font: "font-kalam",
        for: "notes",
      },
    ],
    copyright: "Copyright (c) 2014, Girish Dalvi, Ek Type. All rights reserved.",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/mukta/OFL.txt",
  },
} as const satisfies Item;

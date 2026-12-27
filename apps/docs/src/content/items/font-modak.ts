import type { Item } from "../item.ts";
import { noBold } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-modak",
  title: "Modak",
  description: "Devanagari as plump as the sweet it is named after, with thin gaps inside.",
  category: "typography",
  keywords: ["hindi font", "marathi", "fat", "sweet", "festival", "one weight"],
  notes: [noBold],
  font: {
    family: "Modak",
    import: "Modak",
    variable: "--font-devanagari",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector:
      '[lang|="hi"], [lang|="mr"], [lang|="ne"], [lang|="hi"] :is(h1, h2, h3, h4, h5, h6), [lang|="mr"] :is(h1, h2, h3, h4, h5, h6), [lang|="ne"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/modak",
    weights: ["400"],
    subsets: ["devanagari", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Modak",
  },
  about: {
    class: "display",
    scripts: ["Devanagari", "Latin"],
    languages: ["hi", "mr", "ne"],
    latinKb: 33,
    suits: "festivals, sweets and single large words",
    goesWith: [
      {
        font: "font-baloo-2",
        for: "second lines",
      },
      {
        font: "font-mukta",
        for: "text",
      },
    ],
    copyright: "Copyright (c) 2015 Ek Type (www.ektype.in)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/modak/OFL.txt",
  },
} as const satisfies Item;

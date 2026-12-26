import type { Item } from "../item.ts";
import { noBold } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-rozha-one",
  title: "Rozha One",
  description: "Very thick and very thin strokes in Hindi and English, for big titles.",
  category: "typography",
  keywords: ["hindi font", "didone", "high contrast", "magazine", "one weight"],
  notes: [noBold],
  font: {
    family: "Rozha One",
    import: "Rozha_One",
    variable: "--font-devanagari",
    fallback: "ui-serif, Georgia, serif",
    selector:
      '[lang|="hi"], [lang|="mr"], [lang|="ne"], [lang|="hi"] :is(h1, h2, h3, h4, h5, h6), [lang|="mr"] :is(h1, h2, h3, h4, h5, h6), [lang|="ne"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/rozha-one",
    weights: ["400"],
    subsets: ["devanagari", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Rozha+One",
  },
  about: {
    class: "serif",
    scripts: ["Devanagari", "Latin"],
    languages: ["hi", "mr", "ne"],
    latinKb: 18,
    suits: "magazine titles, films and weddings in Hindi",
    goesWith: [
      {
        font: "font-hind",
        for: "text",
      },
      {
        font: "font-mukta",
        for: "text",
      },
    ],
    copyright: "Copyright (c) 2014, Indian Type Foundry (info@indiantypefoundry.com).",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/rozhaone/OFL.txt",
  },
} as const satisfies Item;

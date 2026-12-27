import type { Item } from "../item.ts";
import { noBold } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-yatra-one",
  title: "Yatra One",
  description: "The brush-painted signs of Mumbai's local trains, in one heavy weight.",
  category: "typography",
  keywords: ["hindi font", "marathi", "mumbai", "railway sign", "one weight"],
  notes: [noBold],
  font: {
    family: "Yatra One",
    import: "Yatra_One",
    variable: "--font-devanagari",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector:
      '[lang|="hi"], [lang|="mr"], [lang|="ne"], [lang|="hi"] :is(h1, h2, h3, h4, h5, h6), [lang|="mr"] :is(h1, h2, h3, h4, h5, h6), [lang|="ne"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/yatra-one",
    weights: ["400"],
    subsets: ["devanagari", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Yatra+One",
  },
  about: {
    class: "display",
    scripts: ["Devanagari", "Latin"],
    languages: ["hi", "mr", "ne"],
    latinKb: 15,
    suits: "travel, food stalls and signs in Hindi or Marathi",
    goesWith: [
      {
        font: "font-mukta",
        for: "text",
      },
      {
        font: "font-hind",
        for: "text",
      },
    ],
    copyright: "Copyright 2014 The Yatra Project Authors.",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/yatraone/OFL.txt",
  },
} as const satisfies Item;

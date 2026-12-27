import type { Item } from "../item.ts";
import { noBold } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-moul",
  title: "Moul",
  description: "The ornate Khmer style of temples, school signs and book covers.",
  category: "typography",
  keywords: ["khmer font", "cambodia", "ornate", "headline", "one weight"],
  notes: [noBold],
  font: {
    family: "Moul",
    import: "Moul",
    variable: "--font-khmer",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="km"], [lang|="km"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/moul",
    weights: ["400"],
    subsets: ["khmer", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Moul",
  },
  about: {
    class: "display",
    scripts: ["Khmer", "Latin"],
    languages: ["km"],
    latinKb: 13,
    suits: "titles, ceremonies and signs in Khmer",
    goesWith: [
      {
        font: "font-hanuman",
        for: "text",
      },
      {
        font: "font-battambang",
        for: "text",
      },
    ],
    copyright: "Copyright 2020 The Moul Project Authors (https://github.com/danhhong/Moul)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/moul/OFL.txt",
  },
} as const satisfies Item;

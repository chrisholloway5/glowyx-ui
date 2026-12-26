import type { Item } from "../item.ts";
import { noBold } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-mogra",
  title: "Mogra",
  description: "Heavy marker letters for Gujarati, with a swinging stroke at the end.",
  category: "typography",
  keywords: ["gujarati font", "marker", "bold", "poster", "one weight"],
  notes: [noBold],
  font: {
    family: "Mogra",
    import: "Mogra",
    variable: "--font-gujarati",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="gu"], [lang|="gu"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/mogra",
    weights: ["400"],
    subsets: ["gujarati", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Mogra",
  },
  about: {
    class: "display",
    scripts: ["Gujarati", "Latin"],
    languages: ["gu"],
    latinKb: 24,
    suits: "posters, food and festivals in Gujarati",
    goesWith: [
      {
        font: "font-hind-vadodara",
        for: "text",
      },
      {
        font: "font-rasa",
        for: "text",
      },
    ],
    copyright: "Copyright 2015 The Mogra Project Authors (https://github.com/lipiraval/mogra)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/mogra/OFL.txt",
  },
} as const satisfies Item;

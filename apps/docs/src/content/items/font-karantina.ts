import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-karantina",
  title: "Karantina",
  description: "A narrow, angular Hebrew poster face drawn during a lockdown.",
  category: "typography",
  keywords: ["hebrew font", "poster", "condensed", "protest", "rtl"],
  font: {
    family: "Karantina",
    import: "Karantina",
    variable: "--font-hebrew",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="he"], [lang|="he"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/karantina",
    weights: ["400", "700"],
    subsets: ["hebrew", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Karantina",
  },
  about: {
    class: "display",
    scripts: ["Hebrew", "Latin"],
    languages: ["he"],
    latinKb: 14,
    suits: "posters, concerts and protest in Hebrew",
    goesWith: [
      {
        font: "font-assistant",
        for: "text",
      },
      {
        font: "font-alef",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2020 The Karantina Project Authors (https://github.com/ronykoch/Karantina)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/karantina/OFL.txt",
  },
} as const satisfies Item;

import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-pirata-one",
  title: "Pirata One",
  description: "A narrow gothic blackletter, simplified so that it stays clean on screens.",
  category: "typography",
  keywords: ["blackletter", "pirate", "gothic", "tattoo", "one weight"],
  notes: [oneWeight],
  font: {
    family: "Pirata One",
    import: "Pirata_One",
    variable: "--font-heading",
    fallback: "ui-serif, Georgia, serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/pirata-one",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Pirata+One",
  },
  about: {
    class: "display",
    scripts: ["Latin"],
    latinKb: 8,
    suits: "pirates, tattoos and tavern signs",
    goesWith: [
      {
        font: "font-im-fell-english",
        for: "text",
      },
      {
        font: "font-eb-garamond",
        for: "text",
      },
    ],
    copyright:
      "Copyright (c) 2012, Rodrigo Fuenzalida, Nicolas Massi (www.taip.com.ar / abc.taip.com.ar), with Reserved Font Name 'Pirata'",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/pirataone/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;

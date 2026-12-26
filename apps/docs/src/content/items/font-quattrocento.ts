import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-quattrocento",
  title: "Quattrocento",
  description: "A sober, wide roman after Renaissance lettering, clear at small sizes.",
  category: "typography",
  keywords: ["renaissance", "classic", "wide", "museum"],
  font: {
    family: "Quattrocento",
    import: "Quattrocento",
    variable: "--font-serif",
    fallback: "ui-serif, Georgia, serif",
    dependency: "@fontsource/quattrocento",
    weights: ["400", "700"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Quattrocento",
  },
  about: {
    class: "serif",
    scripts: ["Latin"],
    latinKb: 35,
    suits: "museums, wine and classical music",
    goesWith: [
      {
        font: "font-quattrocento-sans",
        for: "captions",
      },
      {
        font: "font-raleway",
        for: "captions",
      },
    ],
    copyright:
      "Copyright (c) 2012, Pablo Impallari (www.impallari.com|impallari@gmail.com), Copyright (c) 2012, Igino Marini. (www.ikern.com|mail@iginomarini.com), Copyright (c) 2012, Brenda Gallo. (gbrenda1987@gmail.com), with Reserved Font Name Quattrocento.",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/quattrocento/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;

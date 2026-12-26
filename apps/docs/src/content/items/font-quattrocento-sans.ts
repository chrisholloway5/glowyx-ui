import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-quattrocento-sans",
  title: "Quattrocento Sans",
  description: "A light, classical sans with wide letters and delicate details.",
  category: "typography",
  keywords: ["classic", "elegant", "renaissance", "light"],
  font: {
    family: "Quattrocento Sans",
    import: "Quattrocento_Sans",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource/quattrocento-sans",
    weights: ["400", "700"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Quattrocento+Sans",
  },
  about: {
    class: "sans",
    scripts: ["Latin"],
    italic: true,
    latinKb: 24,
    suits: "museums, wine and quiet company sites",
    goesWith: [
      {
        font: "font-cormorant-garamond",
        for: "headings",
      },
      {
        font: "font-eb-garamond",
        for: "reading",
      },
    ],
    copyright:
      "Copyright (c) 2011, Pablo Impallari (www.impallari.com|impallari@gmail.com), Copyright (c) 2011, Igino Marini. (www.ikern.com|mail@iginomarini.com), Copyright (c) 2011, Brenda Gallo. (gbrenda1987@gmail.com), with Reserved Font Name Quattrocento Sans.",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/quattrocentosans/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;

import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-abril-fatface",
  title: "Abril Fatface",
  description: "A fat poster serif with fine hairlines, for magazine titles and big numbers.",
  category: "typography",
  keywords: ["didone", "poster", "magazine", "large numbers"],
  notes: [oneWeight],
  font: {
    family: "Abril Fatface",
    import: "Abril_Fatface",
    variable: "--font-heading",
    fallback: "ui-serif, Georgia, serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/abril-fatface",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Abril+Fatface",
  },
  about: {
    class: "display",
    scripts: ["Latin"],
    latinKb: 13,
    suits: "magazine titles, food and large numbers",
    goesWith: [
      {
        font: "font-lato",
        for: "text",
      },
      {
        font: "font-poppins",
        for: "text",
      },
    ],
    copyright:
      'Copyright (c) 2011, TypeTogether (www.type-together.com), with Reserved Font Names "Abril" and "Abril Fatface"',
    licenceText: "https://github.com/google/fonts/blob/main/ofl/abrilfatface/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;

import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-bebas-neue",
  title: "Bebas Neue",
  description: "Tall, narrow capitals with no small letters, for short and loud headlines.",
  category: "typography",
  keywords: ["all caps", "poster", "condensed", "sport", "film title"],
  notes: [oneWeight],
  font: {
    family: "Bebas Neue",
    import: "Bebas_Neue",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/bebas-neue",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Bebas+Neue",
  },
  about: {
    class: "display",
    scripts: ["Latin"],
    latinKb: 14,
    suits: "posters, sport and film titles",
    goesWith: [
      {
        font: "font-open-sans",
        for: "text",
      },
      {
        font: "font-montserrat",
        for: "text",
      },
    ],
    copyright: "Copyright © 2010 by Dharma Type.",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/bebasneue/OFL.txt",
  },
} as const satisfies Item;

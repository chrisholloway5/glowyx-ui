import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-pairing-poster",
  title: "Poster Pairing",
  description: "Tall capitals over plain Open Sans, for events, sport and film.",
  category: "typography",
  keywords: ["event", "sport", "film", "all caps"],
  needs: ["font-open-sans", "font-roboto-mono"],
  notes: [
    {
      id: "fonts",
      title: "Its fonts",
      text: "Bebas Neue is for headings, Open Sans for text, Roboto Mono for code. It suits events, sport and film.",
    },
    oneWeight,
  ],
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
  pairing: {
    heading: "font-bebas-neue",
    body: "font-open-sans",
    mono: "font-roboto-mono",
  },
} as const satisfies Item;

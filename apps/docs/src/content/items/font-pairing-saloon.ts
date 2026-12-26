import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-pairing-saloon",
  title: "Saloon Pairing",
  description: "Wood type of the American West over an even slab: slabs from top to bottom.",
  category: "typography",
  keywords: ["western", "barbecue", "brewery", "slab"],
  needs: ["font-arvo", "font-courier-prime"],
  notes: [
    {
      id: "fonts",
      title: "Its fonts",
      text: "Rye is for headings, Arvo for text, Courier Prime for code. It suits barbecues, breweries and country music.",
    },
    oneWeight,
  ],
  font: {
    family: "Rye",
    import: "Rye",
    variable: "--font-heading",
    fallback: "ui-serif, Georgia, serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/rye",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Rye",
  },
  pairing: {
    heading: "font-rye",
    body: "font-arvo",
    mono: "font-courier-prime",
  },
} as const satisfies Item;

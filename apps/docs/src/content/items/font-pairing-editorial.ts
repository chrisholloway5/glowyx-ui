import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-pairing-editorial",
  title: "Editorial Pairing",
  description: "Elegant Playfair titles with warm Lato text, for magazines and travel.",
  category: "typography",
  keywords: ["magazine", "fashion", "food", "serif and sans"],
  needs: ["font-lato", "font-ibm-plex-mono"],
  notes: [
    {
      id: "fonts",
      title: "Its fonts",
      text: "Playfair Display is for headings, Lato for text, IBM Plex Mono for code. It suits magazines, fashion and travel.",
    },
  ],
  font: {
    family: "Playfair Display",
    import: "Playfair_Display",
    variable: "--font-heading",
    fallback: "ui-serif, Georgia, serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource-variable/playfair-display",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Playfair+Display",
  },
  pairing: {
    heading: "font-playfair-display",
    body: "font-lato",
    mono: "font-ibm-plex-mono",
  },
} as const satisfies Item;

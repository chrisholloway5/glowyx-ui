import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-pairing-classic",
  title: "Classic Pairing",
  description: "Garamond for titles and text, in the manner of a printed book.",
  category: "typography",
  keywords: ["book", "poems", "wine", "garamond"],
  needs: ["font-eb-garamond", "font-ibm-plex-mono"],
  notes: [
    {
      id: "fonts",
      title: "Its fonts",
      text: "EB Garamond is for headings and text, IBM Plex Mono for code. It suits books, poems and wine.",
    },
  ],
  font: {
    family: "EB Garamond",
    import: "EB_Garamond",
    variable: "--font-heading",
    fallback: "ui-serif, Georgia, serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource-variable/eb-garamond",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/EB+Garamond",
  },
  pairing: {
    heading: "font-eb-garamond",
    body: "font-eb-garamond",
    mono: "font-ibm-plex-mono",
  },
} as const satisfies Item;

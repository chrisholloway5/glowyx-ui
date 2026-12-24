import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-pairing-elegant",
  title: "Elegant Pairing",
  description: "Fine Cormorant titles over light Raleway, for hotels and weddings.",
  category: "typography",
  keywords: ["hotel", "wedding", "jewellery", "luxury"],
  needs: ["font-raleway", "font-ibm-plex-mono"],
  notes: [
    {
      id: "fonts",
      title: "Its fonts",
      text: "Cormorant Garamond is for headings, Raleway for text, IBM Plex Mono for code. It suits hotels, jewellery and weddings.",
    },
  ],
  font: {
    family: "Cormorant Garamond",
    import: "Cormorant_Garamond",
    variable: "--font-heading",
    fallback: "ui-serif, Georgia, serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource-variable/cormorant-garamond",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Cormorant+Garamond",
  },
  pairing: {
    heading: "font-cormorant-garamond",
    body: "font-raleway",
    mono: "font-ibm-plex-mono",
  },
} as const satisfies Item;

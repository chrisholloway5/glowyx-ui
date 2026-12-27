import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-pairing-japanese",
  title: "Japanese Pairing",
  description: "Garamond and a mincho after an old Tokyo foundry: metal type on both sides.",
  category: "typography",
  keywords: ["japanese", "mincho", "book", "museum"],
  needs: ["font-eb-garamond", "font-shippori-mincho", "font-m-plus-1-code"],
  notes: [
    {
      id: "fonts",
      title: "Its fonts",
      text: "EB Garamond is for headings and text, Shippori Mincho for Japanese, M PLUS 1 Code for code. It suits books, museums and tea in Japanese.",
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
    mono: "font-m-plus-1-code",
    script: "font-shippori-mincho",
  },
} as const satisfies Item;

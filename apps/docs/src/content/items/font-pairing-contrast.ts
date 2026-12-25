import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-pairing-contrast",
  title: "Contrast Pairing",
  description: "Three DM faces: high contrast in titles, low in text, one width in code.",
  category: "typography",
  keywords: ["brand", "product page", "start-up", "serif and sans"],
  needs: ["font-dm-sans", "font-dm-mono"],
  notes: [
    {
      id: "fonts",
      title: "Its fonts",
      text: "DM Serif Display is for headings, DM Sans for text, DM Mono for code. It suits brands, product pages and start-ups.",
    },
    oneWeight,
  ],
  font: {
    family: "DM Serif Display",
    import: "DM_Serif_Display",
    variable: "--font-heading",
    fallback: "ui-serif, Georgia, serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/dm-serif-display",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/DM+Serif+Display",
  },
  pairing: {
    heading: "font-dm-serif-display",
    body: "font-dm-sans",
    mono: "font-dm-mono",
  },
} as const satisfies Item;

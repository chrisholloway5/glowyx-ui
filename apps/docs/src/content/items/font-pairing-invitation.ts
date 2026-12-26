import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-pairing-invitation",
  title: "Invitation Pairing",
  description: "A slanting roundhand over Garamond, as on a printed wedding card.",
  category: "typography",
  keywords: ["wedding", "calligraphy", "menu", "script and serif"],
  needs: ["font-eb-garamond", "font-courier-prime"],
  notes: [
    {
      id: "fonts",
      title: "Its fonts",
      text: "Pinyon Script is for headings, EB Garamond for text, Courier Prime for code. It suits weddings, anniversaries and menus.",
    },
    oneWeight,
  ],
  font: {
    family: "Pinyon Script",
    import: "Pinyon_Script",
    variable: "--font-heading",
    fallback: "cursive",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/pinyon-script",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Pinyon+Script",
  },
  pairing: {
    heading: "font-pinyon-script",
    body: "font-eb-garamond",
    mono: "font-courier-prime",
  },
} as const satisfies Item;

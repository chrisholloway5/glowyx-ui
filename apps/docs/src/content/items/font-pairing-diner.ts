import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-pairing-diner",
  title: "Diner Pairing",
  description: "A bold script for the sign and a warm sans for the menu, by the same designer.",
  category: "typography",
  keywords: ["café", "burger", "bakery", "script and sans"],
  needs: ["font-cabin", "font-courier-prime"],
  notes: [
    {
      id: "fonts",
      title: "Its fonts",
      text: "Lobster is for headings, Cabin for text, Courier Prime for code. It suits cafés, burger bars and bakeries.",
    },
    oneWeight,
  ],
  font: {
    family: "Lobster",
    import: "Lobster",
    variable: "--font-heading",
    fallback: "cursive",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/lobster",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Lobster",
  },
  pairing: {
    heading: "font-lobster",
    body: "font-cabin",
    mono: "font-courier-prime",
  },
} as const satisfies Item;

import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-pairing-letterpress",
  title: "Letterpress Pairing",
  description:
    "Caslon in two cuts, as printers had it: a fine one for titles, a firm one for text.",
  category: "typography",
  keywords: ["caslon", "print", "magazine", "menu"],
  needs: ["font-libre-caslon-text", "font-courier-prime"],
  notes: [
    {
      id: "fonts",
      title: "Its fonts",
      text: "Libre Caslon Display is for headings, Libre Caslon Text for text, Courier Prime for code. It suits literary magazines, menus and local history.",
    },
    oneWeight,
  ],
  font: {
    family: "Libre Caslon Display",
    import: "Libre_Caslon_Display",
    variable: "--font-heading",
    fallback: "ui-serif, Georgia, serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/libre-caslon-display",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Libre+Caslon+Display",
  },
  pairing: {
    heading: "font-libre-caslon-display",
    body: "font-libre-caslon-text",
    mono: "font-courier-prime",
  },
} as const satisfies Item;

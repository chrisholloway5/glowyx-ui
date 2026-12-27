import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-pairing-siblings",
  title: "Siblings Pairing",
  description: "Roboto three times on one skeleton: with slabs, without, and at a fixed width.",
  category: "typography",
  keywords: ["android", "roboto", "settings", "slab and sans"],
  needs: ["font-roboto", "font-roboto-mono"],
  notes: [
    {
      id: "fonts",
      title: "Its fonts",
      text: "Roboto Slab is for headings, Roboto for text, Roboto Mono for code. It suits apps, settings and tables.",
    },
  ],
  font: {
    family: "Roboto Slab",
    import: "Roboto_Slab",
    variable: "--font-heading",
    fallback: "ui-serif, Georgia, serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource-variable/roboto-slab",
    subsets: ["latin"],
    licence: "Apache-2.0",
    source: "https://fonts.google.com/specimen/Roboto+Slab",
  },
  pairing: {
    heading: "font-roboto-slab",
    body: "font-roboto",
    mono: "font-roboto-mono",
  },
} as const satisfies Item;

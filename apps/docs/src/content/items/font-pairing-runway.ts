import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-pairing-runway",
  title: "Runway Pairing",
  description: "Bodoni's thick and thin against even, geometric Jost: each sharpens the other.",
  category: "typography",
  keywords: ["fashion", "beauty", "perfume", "didone"],
  needs: ["font-jost", "font-dm-mono"],
  notes: [
    {
      id: "fonts",
      title: "Its fonts",
      text: "Bodoni Moda is for headings, Jost for text, DM Mono for code. It suits fashion, beauty and perfume.",
    },
  ],
  font: {
    family: "Bodoni Moda",
    import: "Bodoni_Moda",
    variable: "--font-heading",
    fallback: "ui-serif, Georgia, serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource-variable/bodoni-moda",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Bodoni+Moda",
  },
  pairing: {
    heading: "font-bodoni-moda",
    body: "font-jost",
    mono: "font-dm-mono",
  },
} as const satisfies Item;

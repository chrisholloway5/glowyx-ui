import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-pairing-gallery",
  title: "Gallery Pairing",
  description: "Wide Syne titles with calm Work Sans text, for portfolios and culture.",
  category: "typography",
  keywords: ["portfolio", "art", "museum", "culture"],
  needs: ["font-work-sans", "font-space-mono"],
  notes: [
    {
      id: "fonts",
      title: "Its fonts",
      text: "Syne is for headings, Work Sans for text, Space Mono for code. It suits portfolios and culture.",
    },
  ],
  font: {
    family: "Syne",
    import: "Syne",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource-variable/syne",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Syne",
  },
  pairing: {
    heading: "font-syne",
    body: "font-work-sans",
    mono: "font-space-mono",
  },
} as const satisfies Item;

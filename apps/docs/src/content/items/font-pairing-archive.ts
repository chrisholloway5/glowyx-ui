import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-pairing-archive",
  title: "Archive Pairing",
  description: "Three PT sisters, drawn together for Latin and for all the Cyrillic of Russia.",
  category: "typography",
  keywords: ["cyrillic", "russian", "archive", "report"],
  needs: ["font-pt-sans", "font-pt-mono"],
  notes: [
    {
      id: "fonts",
      title: "Its fonts",
      text: "PT Serif is for headings, PT Sans for text, PT Mono for code. It suits archives, reports and sites in Cyrillic languages.",
    },
  ],
  font: {
    family: "PT Serif",
    import: "PT_Serif",
    variable: "--font-heading",
    fallback: "ui-serif, Georgia, serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/pt-serif",
    weights: ["400", "700"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/PT+Serif",
  },
  pairing: {
    heading: "font-pt-serif",
    body: "font-pt-sans",
    mono: "font-pt-mono",
  },
} as const satisfies Item;

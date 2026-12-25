import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-pairing-literary",
  title: "Literary Pairing",
  description: "Alegreya and its sans share one calligraphic rhythm, made for reading books.",
  category: "typography",
  keywords: ["novel", "publisher", "literature", "serif and sans"],
  needs: ["font-alegreya-sans", "font-fira-mono"],
  notes: [
    {
      id: "fonts",
      title: "Its fonts",
      text: "Alegreya is for headings, Alegreya Sans for text, Fira Mono for code. It suits publishers, novels and book fairs.",
    },
  ],
  font: {
    family: "Alegreya",
    import: "Alegreya",
    variable: "--font-heading",
    fallback: "ui-serif, Georgia, serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource-variable/alegreya",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Alegreya",
  },
  pairing: {
    heading: "font-alegreya",
    body: "font-alegreya-sans",
    mono: "font-fira-mono",
  },
} as const satisfies Item;

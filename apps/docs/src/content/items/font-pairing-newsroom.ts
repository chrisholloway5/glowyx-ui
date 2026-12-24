import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-pairing-newsroom",
  title: "Newsroom Pairing",
  description: "Firm sans headlines over a reading serif, for news and long articles.",
  category: "typography",
  keywords: ["news", "newspaper", "long read", "sans and serif"],
  needs: ["font-literata", "font-roboto-mono"],
  notes: [
    {
      id: "fonts",
      title: "Its fonts",
      text: "Archivo is for headings, Literata for text, Roboto Mono for code. It suits news and long articles.",
    },
  ],
  font: {
    family: "Archivo",
    import: "Archivo",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource-variable/archivo",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Archivo",
  },
  pairing: {
    heading: "font-archivo",
    body: "font-literata",
    mono: "font-roboto-mono",
  },
} as const satisfies Item;

import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-pairing-tamil",
  title: "Tamil Pairing",
  description: "Noto Serif with its Tamil, which has a slanted style where Latin has an italic.",
  category: "typography",
  keywords: ["tamil", "sri lanka", "magazine", "noto"],
  needs: ["font-noto-serif", "font-noto-serif-tamil", "font-noto-sans-mono"],
  notes: [
    {
      id: "fonts",
      title: "Its fonts",
      text: "Noto Sans is for headings, Noto Serif for text, Noto Serif Tamil for Tamil, Noto Sans Mono for code. It suits magazines and stories in Tamil.",
    },
  ],
  font: {
    family: "Noto Sans",
    import: "Noto_Sans",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource-variable/noto-sans",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Noto+Sans",
  },
  pairing: {
    heading: "font-noto-sans",
    body: "font-noto-serif",
    mono: "font-noto-sans-mono",
    script: "font-noto-serif-tamil",
  },
} as const satisfies Item;

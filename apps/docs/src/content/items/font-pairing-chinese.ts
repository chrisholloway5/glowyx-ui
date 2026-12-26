import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-pairing-chinese",
  title: "Chinese Pairing",
  description: "Source Serif with the Chinese serif that was drawn around its Latin letters.",
  category: "typography",
  keywords: ["chinese", "songti", "book", "essay"],
  needs: ["font-source-serif-4", "font-noto-serif-sc", "font-source-code-pro"],
  notes: [
    {
      id: "fonts",
      title: "Its fonts",
      text: "Source Serif 4 is for headings and text, Noto Serif SC for Simplified Chinese, Source Code Pro for code. It suits books, essays and news in simplified Chinese.",
    },
  ],
  font: {
    family: "Source Serif 4",
    import: "Source_Serif_4",
    variable: "--font-heading",
    fallback: "ui-serif, Georgia, serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource-variable/source-serif-4",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Source+Serif+4",
  },
  pairing: {
    heading: "font-source-serif-4",
    body: "font-source-serif-4",
    mono: "font-source-code-pro",
    script: "font-noto-serif-sc",
  },
} as const satisfies Item;

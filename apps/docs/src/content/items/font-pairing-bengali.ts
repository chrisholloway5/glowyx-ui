import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-pairing-bengali",
  title: "Bengali Pairing",
  description: "Noto Serif in both scripts, with the same nine weights and two widths.",
  category: "typography",
  keywords: ["bengali", "bangla", "assamese", "book"],
  needs: ["font-noto-serif", "font-noto-serif-bengali", "font-noto-sans-mono"],
  notes: [
    {
      id: "fonts",
      title: "Its fonts",
      text: "Noto Serif is for headings and text, Noto Serif Bengali for Bengali, Noto Sans Mono for code. It suits articles and books in Bengali.",
    },
  ],
  font: {
    family: "Noto Serif",
    import: "Noto_Serif",
    variable: "--font-heading",
    fallback: "ui-serif, Georgia, serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource-variable/noto-serif",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Noto+Serif",
  },
  pairing: {
    heading: "font-noto-serif",
    body: "font-noto-serif",
    mono: "font-noto-sans-mono",
    script: "font-noto-serif-bengali",
  },
} as const satisfies Item;

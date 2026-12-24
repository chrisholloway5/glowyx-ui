import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-pairing-young",
  title: "Young Pairing",
  description: "Plus Jakarta Sans throughout, with bold weights to carry the titles.",
  category: "typography",
  keywords: ["startup", "consumer app", "modern", "mobile app"],
  needs: ["font-plus-jakarta-sans", "font-jetbrains-mono"],
  notes: [
    {
      id: "fonts",
      title: "Its fonts",
      text: "Plus Jakarta Sans is for headings and text, JetBrains Mono for code. It suits apps for consumers.",
    },
  ],
  font: {
    family: "Plus Jakarta Sans",
    import: "Plus_Jakarta_Sans",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource-variable/plus-jakarta-sans",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Plus+Jakarta+Sans",
  },
  pairing: {
    heading: "font-plus-jakarta-sans",
    body: "font-plus-jakarta-sans",
    mono: "font-jetbrains-mono",
  },
} as const satisfies Item;

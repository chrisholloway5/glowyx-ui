import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-pairing-two-alphabets",
  title: "Two Alphabets Pairing",
  description: "Unbounded and Onest, both at home in Latin and Cyrillic.",
  category: "typography",
  keywords: ["cyrillic", "ukrainian", "russian", "bilingual"],
  needs: ["font-onest", "font-jetbrains-mono"],
  notes: [
    {
      id: "fonts",
      title: "Its fonts",
      text: "Unbounded is for headings, Onest for text, JetBrains Mono for code. It suits sites in Cyrillic languages.",
    },
  ],
  font: {
    family: "Unbounded",
    import: "Unbounded",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource-variable/unbounded",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Unbounded",
  },
  pairing: {
    heading: "font-unbounded",
    body: "font-onest",
    mono: "font-jetbrains-mono",
  },
} as const satisfies Item;

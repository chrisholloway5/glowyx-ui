import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-pairing-handset",
  title: "Handset Pairing",
  description: "Fira was made for the small screens of phones, and its code font keeps the look.",
  category: "typography",
  keywords: ["mobile", "app", "help page", "small text"],
  needs: ["font-fira-sans", "font-fira-code"],
  notes: [
    {
      id: "fonts",
      title: "Its fonts",
      text: "Fira Sans is for headings and text, Fira Code for code. It suits apps, help pages and dense lists.",
    },
  ],
  font: {
    family: "Fira Sans",
    import: "Fira_Sans",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/fira-sans",
    weights: ["400", "500", "600", "700"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Fira+Sans",
  },
  pairing: {
    heading: "font-fira-sans",
    body: "font-fira-sans",
    mono: "font-fira-code",
  },
} as const satisfies Item;

import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-pairing-persian",
  title: "Persian Pairing",
  description: "Roboto with Vazirmatn, whose own Latin letters are Roboto's.",
  category: "typography",
  keywords: ["persian", "farsi", "dashboard", "rtl"],
  needs: ["font-roboto", "font-vazirmatn", "font-roboto-mono"],
  notes: [
    {
      id: "fonts",
      title: "Its fonts",
      text: "Roboto is for headings and text, Vazirmatn for Arabic, Roboto Mono for code. It suits apps and dashboards in Persian.",
    },
  ],
  font: {
    family: "Roboto",
    import: "Roboto",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource-variable/roboto",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Roboto",
  },
  pairing: {
    heading: "font-roboto",
    body: "font-roboto",
    mono: "font-roboto-mono",
    arabic: "font-vazirmatn",
  },
} as const satisfies Item;

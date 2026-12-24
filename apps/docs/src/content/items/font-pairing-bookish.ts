import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-pairing-bookish",
  title: "Bookish Pairing",
  description: "Soft Fraunces titles over plain Source Sans text, for blogs, food and crafts.",
  category: "typography",
  keywords: ["blog", "food", "crafts", "serif and sans"],
  needs: ["font-source-sans-3", "font-source-code-pro"],
  notes: [
    {
      id: "fonts",
      title: "Its fonts",
      text: "Fraunces is for headings, Source Sans 3 for text, Source Code Pro for code. It suits blogs, food and crafts.",
    },
  ],
  font: {
    family: "Fraunces",
    import: "Fraunces",
    variable: "--font-heading",
    fallback: "ui-serif, Georgia, serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource-variable/fraunces",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Fraunces",
  },
  pairing: {
    heading: "font-fraunces",
    body: "font-source-sans-3",
    mono: "font-source-code-pro",
  },
} as const satisfies Item;

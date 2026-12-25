import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-pairing-tavern",
  title: "Tavern Pairing",
  description: "A blackletter that stays readable, over a book face from an older print shop.",
  category: "typography",
  keywords: ["fantasy", "medieval", "blackletter", "role-playing"],
  needs: ["font-crimson-pro", "font-cutive-mono"],
  notes: [
    {
      id: "fonts",
      title: "Its fonts",
      text: "Grenze Gotisch is for headings, Crimson Pro for text, Cutive Mono for code. It suits fantasy games, brewing and medieval fairs.",
    },
  ],
  font: {
    family: "Grenze Gotisch",
    import: "Grenze_Gotisch",
    variable: "--font-heading",
    fallback: "ui-serif, Georgia, serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource-variable/grenze-gotisch",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Grenze+Gotisch",
  },
  pairing: {
    heading: "font-grenze-gotisch",
    body: "font-crimson-pro",
    mono: "font-cutive-mono",
  },
} as const satisfies Item;

import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-pairing-cockpit",
  title: "Cockpit Pairing",
  description: "One family drawn for aircraft screens, where no figure may be mistaken.",
  category: "typography",
  keywords: ["aviation", "instruments", "control room", "legibility"],
  needs: ["font-b612", "font-b612-mono"],
  notes: [
    {
      id: "fonts",
      title: "Its fonts",
      text: "B612 is for headings and text, B612 Mono for code. It suits control rooms, instruments and maps.",
    },
  ],
  font: {
    family: "B612",
    import: "B612",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/b612",
    weights: ["400", "700"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/B612",
  },
  pairing: {
    heading: "font-b612",
    body: "font-b612",
    mono: "font-b612-mono",
  },
} as const satisfies Item;

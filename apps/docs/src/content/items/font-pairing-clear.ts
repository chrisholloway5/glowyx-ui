import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-pairing-clear",
  title: "Clear Pairing",
  description: "The Atkinson Hyperlegible family throughout, for readers with low vision.",
  category: "typography",
  keywords: ["accessible fonts", "low vision", "health", "school"],
  needs: ["font-atkinson-hyperlegible-next", "font-atkinson-hyperlegible-mono"],
  notes: [
    {
      id: "fonts",
      title: "Its fonts",
      text: "Atkinson Hyperlegible Next is for headings and text, Atkinson Hyperlegible Mono for code. It suits health, services and schools.",
    },
  ],
  font: {
    family: "Atkinson Hyperlegible Next",
    import: "Atkinson_Hyperlegible_Next",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource-variable/atkinson-hyperlegible-next",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Atkinson+Hyperlegible+Next",
  },
  pairing: {
    heading: "font-atkinson-hyperlegible-next",
    body: "font-atkinson-hyperlegible-next",
    mono: "font-atkinson-hyperlegible-mono",
  },
} as const satisfies Item;

import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-pairing-friendly",
  title: "Friendly Pairing",
  description: "Rounded Nunito for titles and text, for learning, families and health.",
  category: "typography",
  keywords: ["rounded", "education", "children", "health"],
  needs: ["font-nunito", "font-fira-code"],
  notes: [
    {
      id: "fonts",
      title: "Its fonts",
      text: "Nunito is for headings and text, Fira Code for code. It suits learning, families and health.",
    },
  ],
  font: {
    family: "Nunito",
    import: "Nunito",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource-variable/nunito",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Nunito",
  },
  pairing: {
    heading: "font-nunito",
    body: "font-nunito",
    mono: "font-fira-code",
  },
} as const satisfies Item;

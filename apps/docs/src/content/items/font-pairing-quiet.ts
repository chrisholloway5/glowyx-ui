import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-pairing-quiet",
  title: "Quiet Pairing",
  description: "Inter for titles and text with JetBrains Mono: a neutral voice for any tool.",
  category: "typography",
  keywords: ["dashboard", "admin", "neutral", "app"],
  needs: ["font-inter", "font-jetbrains-mono"],
  notes: [
    {
      id: "fonts",
      title: "Its fonts",
      text: "Inter is for headings and text, JetBrains Mono for code. It suits dashboards and admin tools.",
    },
  ],
  font: {
    family: "Inter",
    import: "Inter",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource-variable/inter",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Inter",
  },
  pairing: {
    heading: "font-inter",
    body: "font-inter",
    mono: "font-jetbrains-mono",
  },
} as const satisfies Item;

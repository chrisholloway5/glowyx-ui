import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-pairing-space",
  title: "Space Pairing",
  description: "Quirky Space Grotesk titles over neutral Inter, for technology and hardware.",
  category: "typography",
  keywords: ["technology", "hardware", "science", "startup"],
  needs: ["font-inter", "font-space-mono"],
  notes: [
    {
      id: "fonts",
      title: "Its fonts",
      text: "Space Grotesk is for headings, Inter for text, Space Mono for code. It suits technology and hardware.",
    },
  ],
  font: {
    family: "Space Grotesk",
    import: "Space_Grotesk",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource-variable/space-grotesk",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Space+Grotesk",
  },
  pairing: {
    heading: "font-space-grotesk",
    body: "font-inter",
    mono: "font-space-mono",
  },
} as const satisfies Item;

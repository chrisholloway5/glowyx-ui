import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-pairing-technical",
  title: "Technical Pairing",
  description: "Geist with its own code font, for developer tools and documentation.",
  category: "typography",
  keywords: ["developer tools", "documentation", "vercel", "geist"],
  needs: ["font-geist", "font-geist-mono"],
  notes: [
    {
      id: "fonts",
      title: "Its fonts",
      text: "Geist is for headings and text, Geist Mono for code. It suits developer tools and documentation.",
    },
  ],
  font: {
    family: "Geist",
    import: "Geist",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource-variable/geist",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Geist",
  },
  pairing: {
    heading: "font-geist",
    body: "font-geist",
    mono: "font-geist-mono",
  },
} as const satisfies Item;

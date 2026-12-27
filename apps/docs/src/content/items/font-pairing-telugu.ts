import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-pairing-telugu",
  title: "Telugu Pairing",
  description: "Open Sans with Hind Guntur, two open and even faces, both with a true bold.",
  category: "typography",
  keywords: ["telugu", "news", "learning", "forms"],
  needs: ["font-open-sans", "font-hind-guntur", "font-fira-code"],
  notes: [
    {
      id: "fonts",
      title: "Its fonts",
      text: "Open Sans is for headings and text, Hind Guntur for Telugu, Fira Code for code. It suits news, learning and public services in Telugu.",
    },
  ],
  font: {
    family: "Open Sans",
    import: "Open_Sans",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource-variable/open-sans",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Open+Sans",
  },
  pairing: {
    heading: "font-open-sans",
    body: "font-open-sans",
    mono: "font-fira-code",
    script: "font-hind-guntur",
  },
} as const satisfies Item;

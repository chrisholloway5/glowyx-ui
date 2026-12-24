import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-pairing-many-languages",
  title: "Many Languages Pairing",
  description: "Noto for text and code, ready to grow by a font for each script.",
  category: "typography",
  keywords: ["multilingual", "international", "translation", "noto"],
  needs: ["font-noto-sans", "font-noto-sans-mono"],
  notes: [
    {
      id: "fonts",
      title: "Its fonts",
      text: "Noto Sans is for headings and text, Noto Sans Mono for code. It suits sites in many languages.",
    },
  ],
  font: {
    family: "Noto Sans",
    import: "Noto_Sans",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource-variable/noto-sans",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Noto+Sans",
  },
  pairing: {
    heading: "font-noto-sans",
    body: "font-noto-sans",
    mono: "font-noto-sans-mono",
  },
} as const satisfies Item;

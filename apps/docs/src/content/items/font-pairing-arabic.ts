import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-pairing-arabic",
  title: "Arabic Pairing",
  description: "Montserrat with Alexandria, the Arabic that was drawn as its companion.",
  category: "typography",
  keywords: ["arabic", "bilingual", "brand", "rtl"],
  needs: ["font-montserrat", "font-alexandria", "font-fira-code"],
  notes: [
    {
      id: "fonts",
      title: "Its fonts",
      text: "Montserrat is for headings and text, Alexandria for Arabic, Fira Code for code. It suits brands and shops in Arabic and English.",
    },
  ],
  font: {
    family: "Montserrat",
    import: "Montserrat",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource-variable/montserrat",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Montserrat",
  },
  pairing: {
    heading: "font-montserrat",
    body: "font-montserrat",
    mono: "font-fira-code",
    arabic: "font-alexandria",
  },
} as const satisfies Item;

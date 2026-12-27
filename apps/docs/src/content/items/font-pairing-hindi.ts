import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-pairing-hindi",
  title: "Hindi Pairing",
  description: "Merriweather with Martel, a Devanagari with Merriweather for its Latin.",
  category: "typography",
  keywords: ["hindi", "devanagari", "marathi", "news"],
  needs: ["font-merriweather", "font-martel", "font-source-code-pro"],
  notes: [
    {
      id: "fonts",
      title: "Its fonts",
      text: "Merriweather is for headings and text, Martel for Devanagari, Source Code Pro for code. It suits news and long texts in Hindi.",
    },
  ],
  font: {
    family: "Merriweather",
    import: "Merriweather",
    variable: "--font-heading",
    fallback: "ui-serif, Georgia, serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource-variable/merriweather",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Merriweather",
  },
  pairing: {
    heading: "font-merriweather",
    body: "font-merriweather",
    mono: "font-source-code-pro",
    script: "font-martel",
  },
} as const satisfies Item;

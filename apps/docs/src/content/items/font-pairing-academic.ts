import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-pairing-academic",
  title: "Academic Pairing",
  description: "A science serif for titles and text, for papers, theses and teaching.",
  category: "typography",
  keywords: ["paper", "thesis", "university", "formulas"],
  needs: ["font-stix-two-text", "font-source-code-pro"],
  notes: [
    {
      id: "fonts",
      title: "Its fonts",
      text: "STIX Two Text is for headings and text, Source Code Pro for code. It suits papers, theses and teaching.",
    },
  ],
  font: {
    family: "STIX Two Text",
    import: "STIX_Two_Text",
    variable: "--font-heading",
    fallback: "ui-serif, Georgia, serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource-variable/stix-two-text",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/STIX+Two+Text",
  },
  pairing: {
    heading: "font-stix-two-text",
    body: "font-stix-two-text",
    mono: "font-source-code-pro",
  },
} as const satisfies Item;

import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-pairing-company",
  title: "Company Pairing",
  description: "One design cut three ways: tight for titles, open for text, fixed for code.",
  category: "typography",
  keywords: ["corporate", "documentation", "cloud", "family"],
  needs: ["font-red-hat-text", "font-red-hat-mono"],
  notes: [
    {
      id: "fonts",
      title: "Its fonts",
      text: "Red Hat Display is for headings, Red Hat Text for text, Red Hat Mono for code. It suits company sites, documentation and clouds.",
    },
  ],
  font: {
    family: "Red Hat Display",
    import: "Red_Hat_Display",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource-variable/red-hat-display",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Red+Hat+Display",
  },
  pairing: {
    heading: "font-red-hat-display",
    body: "font-red-hat-text",
    mono: "font-red-hat-mono",
  },
} as const satisfies Item;

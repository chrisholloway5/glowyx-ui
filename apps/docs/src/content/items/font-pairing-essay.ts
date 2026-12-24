import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-pairing-essay",
  title: "Essay Pairing",
  description: "Newsreader from title to footnote, for essays and newsletters.",
  category: "typography",
  keywords: ["essay", "newsletter", "blog", "all serif"],
  needs: ["font-newsreader", "font-ibm-plex-mono"],
  notes: [
    {
      id: "fonts",
      title: "Its fonts",
      text: "Newsreader is for headings and text, IBM Plex Mono for code. It suits essays and newsletters.",
    },
  ],
  font: {
    family: "Newsreader",
    import: "Newsreader",
    variable: "--font-heading",
    fallback: "ui-serif, Georgia, serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource-variable/newsreader",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Newsreader",
  },
  pairing: {
    heading: "font-newsreader",
    body: "font-newsreader",
    mono: "font-ibm-plex-mono",
  },
} as const satisfies Item;

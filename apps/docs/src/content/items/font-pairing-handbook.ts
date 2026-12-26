import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-pairing-handbook",
  title: "Handbook Pairing",
  description: "Merriweather titles over the sans that was drawn to go with them.",
  category: "typography",
  keywords: ["manual", "guide", "annual report", "serif and sans"],
  needs: ["font-merriweather-sans", "font-source-code-pro"],
  notes: [
    {
      id: "fonts",
      title: "Its fonts",
      text: "Merriweather is for headings, Merriweather Sans for text, Source Code Pro for code. It suits manuals, guides and annual reports.",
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
    body: "font-merriweather-sans",
    mono: "font-source-code-pro",
  },
} as const satisfies Item;

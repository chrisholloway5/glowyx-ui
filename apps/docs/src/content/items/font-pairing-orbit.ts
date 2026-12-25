import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-pairing-orbit",
  title: "Orbit Pairing",
  description: "Wide Michroma over narrow Titillium: both round off a square, not a circle.",
  category: "typography",
  keywords: ["space", "science fiction", "racing", "squared"],
  needs: ["font-titillium-web", "font-share-tech-mono"],
  notes: [
    {
      id: "fonts",
      title: "Its fonts",
      text: "Michroma is for headings, Titillium Web for text, Share Tech Mono for code. It suits space, cars and science fiction.",
    },
    oneWeight,
  ],
  font: {
    family: "Michroma",
    import: "Michroma",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/michroma",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Michroma",
  },
  pairing: {
    heading: "font-michroma",
    body: "font-titillium-web",
    mono: "font-share-tech-mono",
  },
} as const satisfies Item;

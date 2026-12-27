import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-pairing-arcade",
  title: "Arcade Pairing",
  description: "Arcade capitals for a word or two, and squared, readable Exo 2 for the rest.",
  category: "typography",
  keywords: ["game", "retro", "8-bit", "pixel"],
  needs: ["font-exo-2", "font-share-tech-mono"],
  notes: [
    {
      id: "fonts",
      title: "Its fonts",
      text: "Press Start 2P is for headings, Exo 2 for text, Share Tech Mono for code. It suits games, retro nights and game jams.",
    },
    oneWeight,
  ],
  font: {
    family: "Press Start 2P",
    import: "Press_Start_2P",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/press-start-2p",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Press+Start+2P",
  },
  pairing: {
    heading: "font-press-start-2p",
    body: "font-exo-2",
    mono: "font-share-tech-mono",
  },
} as const satisfies Item;

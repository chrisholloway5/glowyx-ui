import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-press-start-2p",
  title: "Press Start 2P",
  description: "The 8-pixel letters of 1980s arcade cabinets; sharp at multiples of 8 px.",
  category: "typography",
  keywords: ["8-bit", "arcade", "retro game", "pixel font", "one weight"],
  notes: [oneWeight],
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
  about: {
    class: "display",
    scripts: ["Latin", "Cyrillic", "Greek"],
    latinKb: 12,
    suits: "arcade games, scores and short retro titles",
    goesWith: [
      {
        font: "font-vt323",
        for: "text",
      },
      {
        font: "font-pixelify-sans",
        for: "second lines",
      },
    ],
    copyright:
      'Copyright 2012 The Press Start 2P Project Authors (cody@zone38.net), with Reserved Font Name "Press Start 2P".',
    licenceText: "https://github.com/google/fonts/blob/main/ofl/pressstart2p/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;

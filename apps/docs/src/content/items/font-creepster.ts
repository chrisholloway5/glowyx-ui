import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-creepster",
  title: "Creepster",
  description: "Ragged horror-film capitals, for one night of the year.",
  category: "typography",
  keywords: ["halloween", "horror", "monster", "one weight"],
  notes: [oneWeight],
  font: {
    family: "Creepster",
    import: "Creepster",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/creepster",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Creepster",
  },
  about: {
    class: "display",
    scripts: ["Latin"],
    latinKb: 26,
    suits: "Halloween, haunted houses and horror films",
    goesWith: [
      {
        font: "font-special-elite",
        for: "text",
      },
      {
        font: "font-work-sans",
        for: "text",
      },
    ],
    copyright:
      'Copyright (c) 2011, Font Diner, Inc (diner@fontdiner.com), with Reserved Font Names "Creepster"',
    licenceText: "https://github.com/google/fonts/blob/main/ofl/creepster/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;

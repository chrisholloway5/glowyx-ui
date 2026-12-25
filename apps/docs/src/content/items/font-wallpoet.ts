import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-wallpoet",
  title: "Wallpoet",
  description: "A squared stencil after messages sprayed on city walls.",
  category: "typography",
  keywords: ["graffiti", "spray stencil", "protest", "wall", "one weight"],
  notes: [oneWeight],
  font: {
    family: "Wallpoet",
    import: "Wallpoet",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/wallpoet",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Wallpoet",
  },
  about: {
    class: "display",
    scripts: ["Latin"],
    latinKb: 11,
    suits: "protest, street art and music",
    goesWith: [
      {
        font: "font-space-mono",
        for: "text",
      },
      {
        font: "font-work-sans",
        for: "text",
      },
    ],
    copyright:
      "Copyright (c) 6 April 2011, Lars Berggren (lars@punktlars.se), with Reserved Font Name Wallpoet.",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/wallpoet/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;

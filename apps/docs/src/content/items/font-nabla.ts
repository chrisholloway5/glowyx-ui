import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-nabla",
  title: "Nabla",
  description: "Letters of golden blocks seen from a corner, with their colours in the font.",
  category: "typography",
  keywords: ["color font", "isometric", "3d", "game", "one weight"],
  notes: [oneWeight],
  font: {
    family: "Nabla",
    import: "Nabla",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/nabla",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Nabla",
  },
  about: {
    class: "display",
    scripts: ["Latin", "Vietnamese"],
    latinKb: 40,
    suits: "game titles and playful large words",
    goesWith: [
      {
        font: "font-rubik",
        for: "text",
      },
      {
        font: "font-space-mono",
        for: "text",
      },
    ],
    copyright: "Copyright 2022 The Nabla Project Authors (https://github.com/justvanrossum/nabla)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/nabla/OFL.txt",
  },
} as const satisfies Item;

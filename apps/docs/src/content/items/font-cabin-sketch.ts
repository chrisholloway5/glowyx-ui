import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-cabin-sketch",
  title: "Cabin Sketch",
  description: "Cabin's letters filled in with pencil strokes, for a hand-drawn heading.",
  category: "typography",
  keywords: ["pencil", "sketch", "hatched", "school", "drawing"],
  font: {
    family: "Cabin Sketch",
    import: "Cabin_Sketch",
    variable: "--font-heading",
    fallback: "cursive",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/cabin-sketch",
    weights: ["400", "700"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Cabin+Sketch",
  },
  about: {
    class: "handwriting",
    scripts: ["Latin"],
    latinKb: 78,
    suits: "school projects, workshops and drawing",
    goesWith: [
      {
        font: "font-cabin",
        for: "text",
      },
      {
        font: "font-open-sans",
        for: "text",
      },
    ],
    copyright:
      'Copyright 2011 The Cabin Project Authors (impallari@gmail.com), with Reserved Font Name "Cabin", "Cabin Sketch".',
    licenceText: "https://github.com/google/fonts/blob/main/ofl/cabinsketch/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;

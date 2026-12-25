import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-titan-one",
  title: "Titan One",
  description: "Very fat, brush-like letters with a cheerful swing.",
  category: "typography",
  keywords: ["fat", "cartoon", "kids", "game", "one weight"],
  notes: [oneWeight],
  font: {
    family: "Titan One",
    import: "Titan_One",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/titan-one",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Titan+One",
  },
  about: {
    class: "display",
    scripts: ["Latin"],
    latinKb: 10,
    suits: "children's games, toys and snacks",
    goesWith: [
      {
        font: "font-nunito",
        for: "text",
      },
      {
        font: "font-varela-round",
        for: "text",
      },
    ],
    copyright:
      "Copyright (c) 2011, Rodrigo Fuenzalida (www.rfuenzalida.com|hello@rfuenzalida.com), with Reserved Font Name Titan.",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/titanone/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;

import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-alex-brush",
  title: "Alex Brush",
  description: "A flowing brush script with short stems, so its lines can stand close.",
  category: "typography",
  keywords: ["brush", "wedding", "flowing", "vietnamese", "one weight"],
  notes: [oneWeight],
  font: {
    family: "Alex Brush",
    import: "Alex_Brush",
    variable: "--font-heading",
    fallback: "cursive",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/alex-brush",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Alex+Brush",
  },
  about: {
    class: "handwriting",
    scripts: ["Latin", "Vietnamese"],
    latinKb: 33,
    suits: "invitations, quotes and certificates",
    goesWith: [
      {
        font: "font-lora",
        for: "text",
      },
      {
        font: "font-raleway",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2011 The Alex Brush Project Authors (https://github.com/googlefonts/alex-brush)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/alexbrush/OFL.txt",
  },
} as const satisfies Item;

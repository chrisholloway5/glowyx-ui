import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-lobster",
  title: "Lobster",
  description: "A bold brush script whose letters change shape to join their neighbours.",
  category: "typography",
  keywords: ["brush script", "sign", "diner", "cyrillic", "one weight"],
  notes: [oneWeight],
  font: {
    family: "Lobster",
    import: "Lobster",
    variable: "--font-heading",
    fallback: "cursive",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/lobster",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Lobster",
  },
  about: {
    class: "handwriting",
    scripts: ["Latin", "Cyrillic", "Vietnamese"],
    latinKb: 33,
    suits: "diners, bakeries and shop signs",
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
      'Copyright 2010 The Lobster Project Authors (https://github.com/impallari/The-Lobster-Font), with Reserved Font Name "Lobster".',
    licenceText: "https://github.com/google/fonts/blob/main/ofl/lobster/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;

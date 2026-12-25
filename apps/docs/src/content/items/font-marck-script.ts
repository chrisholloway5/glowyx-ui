import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-marck-script",
  title: "Marck Script",
  description: "A felt-pen script with unjoined letters, in Latin and Cyrillic.",
  category: "typography",
  keywords: ["cyrillic", "russian", "felt pen", "unjoined", "one weight"],
  notes: [oneWeight],
  font: {
    family: "Marck Script",
    import: "Marck_Script",
    variable: "--font-heading",
    fallback: "cursive",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/marck-script",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Marck+Script",
  },
  about: {
    class: "handwriting",
    scripts: ["Latin", "Cyrillic"],
    latinKb: 13,
    suits: "Russian cards, names and quotes",
    goesWith: [
      {
        font: "font-pt-serif",
        for: "text",
      },
      {
        font: "font-open-sans",
        for: "text",
      },
    ],
    copyright:
      'Copyright (c) 2011, Denis Masharov <denis.masharov@gmail.com> & Marck Fogel, with Reserved Font Name "Marck Script".',
    licenceText: "https://github.com/google/fonts/blob/main/ofl/marckscript/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;

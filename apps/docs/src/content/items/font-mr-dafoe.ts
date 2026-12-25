import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-mr-dafoe",
  title: "Mr Dafoe",
  description: "A fast, heavy brush signature that leans hard to the right.",
  category: "typography",
  keywords: ["signature", "brush", "1940s", "bold", "one weight"],
  notes: [oneWeight],
  font: {
    family: "Mr Dafoe",
    import: "Mr_Dafoe",
    variable: "--font-heading",
    fallback: "cursive",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/mr-dafoe",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Mr+Dafoe",
  },
  about: {
    class: "handwriting",
    scripts: ["Latin"],
    latinKb: 17,
    suits: "signatures, surf shops and film posters",
    goesWith: [
      {
        font: "font-oswald",
        for: "second lines",
      },
      {
        font: "font-work-sans",
        for: "text",
      },
    ],
    copyright:
      'Copyright (c) 2011 Alejandro Paul (sudtipos@sudtipos.com), with Reserved Font Name "Mr Dafoe"',
    licenceText: "https://github.com/google/fonts/blob/main/ofl/mrdafoe/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;

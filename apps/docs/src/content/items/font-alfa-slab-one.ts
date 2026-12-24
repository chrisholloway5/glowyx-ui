import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-alfa-slab-one",
  title: "Alfa Slab One",
  description: "A single, very heavy slab weight, for badges and packaging.",
  category: "typography",
  keywords: ["slab serif", "bold", "badge", "packaging", "poster"],
  notes: [oneWeight],
  font: {
    family: "Alfa Slab One",
    import: "Alfa_Slab_One",
    variable: "--font-heading",
    fallback: "ui-serif, Georgia, serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/alfa-slab-one",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Alfa+Slab+One",
  },
  about: {
    class: "display",
    scripts: ["Latin", "Vietnamese"],
    latinKb: 19,
    suits: "posters, packages and badges",
    goesWith: [
      {
        font: "font-roboto-slab",
        for: "text",
      },
    ],
    copyright:
      'Copyright 2016 The Alfa Slab One Project Authors (http://www.jmsole.cl | info@jmsole.cl), with Reserved Font Name "Alfa Slab".',
    licenceText: "https://github.com/google/fonts/blob/main/ofl/alfaslabone/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;

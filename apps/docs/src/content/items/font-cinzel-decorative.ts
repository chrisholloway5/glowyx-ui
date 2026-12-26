import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-cinzel-decorative",
  title: "Cinzel Decorative",
  description: "Cinzel's Roman capitals with swashes, for the first letters of a title.",
  category: "typography",
  keywords: ["roman", "swash", "capitals", "fantasy", "game"],
  font: {
    family: "Cinzel Decorative",
    import: "Cinzel_Decorative",
    variable: "--font-heading",
    fallback: "ui-serif, Georgia, serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/cinzel-decorative",
    weights: ["400", "700"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Cinzel+Decorative",
  },
  about: {
    class: "display",
    scripts: ["Latin"],
    latinKb: 14,
    suits: "fantasy, wine labels and chapter titles",
    goesWith: [
      {
        font: "font-cinzel",
        for: "second lines",
      },
      {
        font: "font-eb-garamond",
        for: "text",
      },
    ],
    copyright:
      "Copyright (c) 2012 Natanael Gama (info@ndiscovered.com), with Reserved Font Name 'Cinzel'",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/cinzeldecorative/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;

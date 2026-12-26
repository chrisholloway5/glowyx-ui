import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-ysabeau",
  title: "Ysabeau",
  description: "Garamond without its serifs, light and wide, with old-style figures.",
  category: "typography",
  keywords: ["garamond sans", "elegant", "humanist sans", "greek", "cyrillic"],
  font: {
    family: "Ysabeau",
    import: "Ysabeau",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource-variable/ysabeau",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Ysabeau",
  },
  about: {
    class: "sans",
    scripts: ["Latin", "Cyrillic", "Greek", "Vietnamese"],
    axes: [
      {
        tag: "wght",
        min: 1,
        max: 1000,
        default: 400,
      },
    ],
    italic: true,
    latinKb: 43,
    suits: "invitations, books and quiet brands",
    goesWith: [
      {
        font: "font-eb-garamond",
        for: "reading",
      },
      {
        font: "font-cormorant-garamond",
        for: "headings",
      },
    ],
    copyright:
      "Copyright 2023 The Ysabeau Project Authors (https://github.com/CatharsisFonts/Ysabeau)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/ysabeau/OFL.txt",
  },
} as const satisfies Item;

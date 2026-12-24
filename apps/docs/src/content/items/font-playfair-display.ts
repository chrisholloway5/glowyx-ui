import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-playfair-display",
  title: "Playfair Display",
  description: "A high-contrast serif for elegant titles; too fine for small text.",
  category: "typography",
  keywords: ["elegant", "fashion", "magazine", "didone", "headlines"],
  font: {
    family: "Playfair Display",
    import: "Playfair_Display",
    variable: "--font-heading",
    fallback: "ui-serif, Georgia, serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource-variable/playfair-display",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Playfair+Display",
  },
  about: {
    class: "serif",
    scripts: ["Latin", "Cyrillic", "Vietnamese"],
    axes: [
      {
        tag: "wght",
        min: 400,
        max: 900,
        default: 400,
      },
    ],
    italic: true,
    latinKb: 38,
    suits: "fashion, food and magazine headlines",
    goesWith: [
      {
        font: "font-lato",
        for: "body text",
      },
      {
        font: "font-source-sans-3",
        for: "body text",
      },
    ],
    copyright:
      'Copyright 2017 The Playfair Display Project Authors (https://github.com/clauseggers/Playfair-Display), with Reserved Font Name "Playfair Display"',
    licenceText: "https://github.com/google/fonts/blob/main/ofl/playfairdisplay/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;

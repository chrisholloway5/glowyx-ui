import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-cormorant-garamond",
  title: "Cormorant Garamond",
  description: "A delicate display serif with tiny small letters, for sizes from 24 px.",
  category: "typography",
  keywords: ["garamond", "luxury", "wedding", "jewellery", "quotes"],
  font: {
    family: "Cormorant Garamond",
    import: "Cormorant_Garamond",
    variable: "--font-heading",
    fallback: "ui-serif, Georgia, serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource-variable/cormorant-garamond",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Cormorant+Garamond",
  },
  about: {
    class: "serif",
    scripts: ["Latin", "Cyrillic", "Vietnamese"],
    axes: [
      {
        tag: "wght",
        min: 300,
        max: 700,
        default: 400,
      },
    ],
    italic: true,
    latinKb: 38,
    suits: "jewellery, hotels, weddings and large quotations",
    goesWith: [
      {
        font: "font-raleway",
        for: "body text",
      },
      {
        font: "font-montserrat",
        for: "body text",
      },
    ],
    copyright: "Copyright 2015 the Cormorant Project Authors (github.com/CatharsisFonts/Cormorant)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/cormorantgaramond/OFL.txt",
  },
} as const satisfies Item;

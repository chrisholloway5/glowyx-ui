import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-cinzel",
  title: "Cinzel",
  description: "Roman stone capitals, large and small, for titles of a few words.",
  category: "typography",
  keywords: ["roman", "all caps", "museum", "fantasy", "book cover"],
  font: {
    family: "Cinzel",
    import: "Cinzel",
    variable: "--font-heading",
    fallback: "ui-serif, Georgia, serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource-variable/cinzel",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Cinzel",
  },
  about: {
    class: "display",
    scripts: ["Latin"],
    axes: [
      {
        tag: "wght",
        min: 400,
        max: 900,
        default: 400,
      },
    ],
    latinKb: 26,
    suits: "museums, wine, games and book covers",
    goesWith: [
      {
        font: "font-eb-garamond",
        for: "text",
      },
    ],
    copyright: "Copyright 2020 The Cinzel Project Authors (https://github.com/NDISCOVER/Cinzel)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/cinzel/OFL.txt",
  },
} as const satisfies Item;

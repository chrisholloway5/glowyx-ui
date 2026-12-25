import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-libre-franklin",
  title: "Libre Franklin",
  description: "A free reading of Franklin Gothic, the American news sans of 1912.",
  category: "typography",
  keywords: ["franklin gothic alternative", "american gothic", "news", "headline"],
  font: {
    family: "Libre Franklin",
    import: "Libre_Franklin",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource-variable/libre-franklin",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Libre+Franklin",
  },
  about: {
    class: "sans",
    scripts: ["Latin", "Cyrillic", "Vietnamese"],
    axes: [
      {
        tag: "wght",
        min: 100,
        max: 900,
        default: 400,
      },
    ],
    italic: true,
    latinKb: 29,
    suits: "news, posters and plain body text",
    goesWith: [
      {
        font: "font-libre-baskerville",
        for: "reading",
      },
      {
        font: "font-newsreader",
        for: "reading",
      },
    ],
    copyright:
      "Copyright 2020 The Libre Franklin Project Authors (https://github.com/googlefonts/Libre-Franklin)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/librefranklin/OFL.txt",
  },
} as const satisfies Item;

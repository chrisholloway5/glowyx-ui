import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-amatic-sc",
  title: "Amatic SC",
  description: "Tall, thin, hand-drawn capitals, with Hebrew and Cyrillic too.",
  category: "typography",
  keywords: ["thin", "tall capitals", "cafe", "craft", "hebrew", "cyrillic"],
  font: {
    family: "Amatic SC",
    import: "Amatic_SC",
    variable: "--font-heading",
    fallback: "cursive",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/amatic-sc",
    weights: ["400", "700"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Amatic+SC",
  },
  about: {
    class: "handwriting",
    scripts: ["Latin", "Cyrillic", "Hebrew", "Vietnamese"],
    latinKb: 28,
    suits: "cafe boards, crafts and picture books",
    goesWith: [
      {
        font: "font-josefin-sans",
        for: "text",
      },
      {
        font: "font-open-sans",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2015 The Amatic SC Project Authors (https://github.com/googlefonts/AmaticSC)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/amaticsc/OFL.txt",
  },
} as const satisfies Item;

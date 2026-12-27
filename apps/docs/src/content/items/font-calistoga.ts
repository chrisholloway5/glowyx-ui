import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-calistoga",
  title: "Calistoga",
  description: "A railway-poster face from the American West, dark, narrow and cheerful.",
  category: "typography",
  keywords: ["railroad", "santa fe", "vintage", "poster", "one weight"],
  notes: [oneWeight],
  font: {
    family: "Calistoga",
    import: "Calistoga",
    variable: "--font-heading",
    fallback: "ui-serif, Georgia, serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/calistoga",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Calistoga",
  },
  about: {
    class: "display",
    scripts: ["Latin", "Vietnamese"],
    latinKb: 44,
    suits: "food trucks, travel and vintage posters",
    goesWith: [
      {
        font: "font-open-sans",
        for: "text",
      },
      {
        font: "font-karla",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2019 The Calistoga Project Authors (https://github.com/SorkinType/Calistoga)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/calistoga/OFL.txt",
  },
} as const satisfies Item;

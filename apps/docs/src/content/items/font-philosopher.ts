import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-philosopher",
  title: "Philosopher",
  description: "A half-serif between Rotis and calligraphy, for titles with a gentle voice.",
  category: "typography",
  keywords: ["semi-serif", "rotis alternative", "cyrillic", "yoga"],
  font: {
    family: "Philosopher",
    import: "Philosopher",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/philosopher",
    weights: ["400", "700"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Philosopher",
  },
  about: {
    class: "sans",
    scripts: ["Latin", "Cyrillic", "Vietnamese"],
    italic: true,
    latinKb: 22,
    suits: "wellness, fairy tales and book titles",
    goesWith: [
      {
        font: "font-mulish",
        for: "text",
      },
      {
        font: "font-open-sans",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2011 The Philosopher Project Authors (https://github.com/alexeiva/philosopher)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/philosopher/OFL.txt",
  },
} as const satisfies Item;

import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-vollkorn",
  title: "Vollkorn",
  description: "A dark, hearty text serif whose name is German for wholemeal.",
  category: "typography",
  keywords: ["bread and butter", "german", "book", "old-style figures"],
  font: {
    family: "Vollkorn",
    import: "Vollkorn",
    variable: "--font-serif",
    fallback: "ui-serif, Georgia, serif",
    dependency: "@fontsource-variable/vollkorn",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Vollkorn",
  },
  about: {
    class: "serif",
    scripts: ["Latin", "Cyrillic", "Greek", "Vietnamese"],
    axes: [
      {
        tag: "wght",
        min: 400,
        max: 900,
        default: 400,
      },
    ],
    italic: true,
    latinKb: 44,
    suits: "books, recipes and long texts",
    goesWith: [
      {
        font: "font-fira-sans",
        for: "headings",
      },
      {
        font: "font-source-sans-3",
        for: "captions",
      },
    ],
    copyright:
      "Copyright 2017 The Vollkorn Project Authors (https://github.com/FAlthausen/Vollkorn-Typeface)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/vollkorn/OFL.txt",
  },
} as const satisfies Item;

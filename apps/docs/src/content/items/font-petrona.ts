import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-petrona",
  title: "Petrona",
  description: "A compact text serif with playful, brush-like endings.",
  category: "typography",
  keywords: ["personal", "book", "argentina", "blog"],
  font: {
    family: "Petrona",
    import: "Petrona",
    variable: "--font-serif",
    fallback: "ui-serif, Georgia, serif",
    dependency: "@fontsource-variable/petrona",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Petrona",
  },
  about: {
    class: "serif",
    scripts: ["Latin", "Vietnamese"],
    axes: [
      {
        tag: "wght",
        min: 100,
        max: 900,
        default: 400,
      },
    ],
    italic: true,
    latinKb: 45,
    suits: "blogs, food writing and small magazines",
    goesWith: [
      {
        font: "font-work-sans",
        for: "headings",
      },
      {
        font: "font-karla",
        for: "captions",
      },
    ],
    copyright:
      "Copyright 2019 The Petrona Project Authors (https://github.com/RingoSeeber/Petrona)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/petrona/OFL.txt",
  },
} as const satisfies Item;

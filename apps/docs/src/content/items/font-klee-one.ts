import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-klee-one",
  title: "Klee One",
  description: "A pencil-like Japanese textbook hand, calm enough for whole pages.",
  category: "typography",
  keywords: ["japanese font", "handwriting", "pencil", "textbook", "school"],
  font: {
    family: "Klee One",
    import: "Klee_One",
    variable: "--font-japanese",
    fallback: "cursive",
    selector: '[lang|="ja"], [lang|="ja"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/klee-one",
    weights: ["400", "600"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Klee+One",
  },
  about: {
    class: "handwriting",
    scripts: ["Japanese", "Cyrillic", "Latin"],
    languages: ["ja"],
    latinKb: 34,
    sliced: true,
    suits: "schools, letters and picture books in Japanese",
    goesWith: [
      {
        font: "font-zen-maru-gothic",
        for: "headings",
      },
      {
        font: "font-noto-sans-jp",
        for: "the interface",
      },
    ],
    copyright: "Copyright 2020 The Klee Project Authors (https://github.com/fontworks-fonts/Klee)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/kleeone/OFL.txt",
  },
} as const satisfies Item;

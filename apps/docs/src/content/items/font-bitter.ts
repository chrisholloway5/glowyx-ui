import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-bitter",
  title: "Bitter",
  description: "A slab serif made for comfortable reading, even on small screens.",
  category: "typography",
  keywords: ["slab serif", "blog", "e-reader", "news"],
  font: {
    family: "Bitter",
    import: "Bitter",
    variable: "--font-serif",
    fallback: "ui-serif, Georgia, serif",
    dependency: "@fontsource-variable/bitter",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Bitter",
  },
  about: {
    class: "slab",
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
    latinKb: 34,
    suits: "blogs, news and long texts on small screens",
    goesWith: [
      {
        font: "font-work-sans",
        for: "headings",
      },
      {
        font: "font-source-sans-3",
        for: "headings",
      },
    ],
    copyright:
      'Copyright 2011 The Bitter Project Authors (https://github.com/solmatas/BitterPro) with Reserved Font Name "Bitter Pro".',
    licenceText: "https://github.com/google/fonts/blob/main/ofl/bitter/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;

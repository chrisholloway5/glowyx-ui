import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-zilla-slab",
  title: "Zilla Slab",
  description: "A smooth slab serif with a technical air, for headings and reports.",
  category: "typography",
  keywords: ["mozilla", "slab serif", "headings", "reports"],
  font: {
    family: "Zilla Slab",
    import: "Zilla_Slab",
    variable: "--font-serif",
    fallback: "ui-serif, Georgia, serif",
    dependency: "@fontsource/zilla-slab",
    weights: ["400", "500", "600", "700"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Zilla+Slab",
  },
  about: {
    class: "slab",
    scripts: ["Latin"],
    italic: true,
    latinKb: 26,
    suits: "headings, open-source projects and reports",
    goesWith: [
      {
        font: "font-public-sans",
        for: "body text",
      },
    ],
    copyright: "Copyright 2017, The Mozilla Foundation",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/zillaslab/OFL.txt",
  },
} as const satisfies Item;

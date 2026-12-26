import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-old-standard-tt",
  title: "Old Standard TT",
  description: "The modern serif of textbooks from around 1900, thin strokes and all.",
  category: "typography",
  keywords: ["scientific", "1900", "textbook", "cyrillic", "didone"],
  font: {
    family: "Old Standard TT",
    import: "Old_Standard_TT",
    variable: "--font-serif",
    fallback: "ui-serif, Georgia, serif",
    dependency: "@fontsource/old-standard-tt",
    weights: ["400", "700"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Old+Standard+TT",
  },
  about: {
    class: "serif",
    scripts: ["Latin", "Cyrillic", "Vietnamese"],
    italic: true,
    latinKb: 23,
    suits: "classics, mathematics and old-fashioned papers",
    goesWith: [
      {
        font: "font-oswald",
        for: "headings",
      },
      {
        font: "font-pt-sans",
        for: "captions",
      },
    ],
    copyright: "Copyright 2011 The Old Standard Project Authors (amkryukov@gmail.com)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/oldstandardtt/OFL.txt",
  },
} as const satisfies Item;

import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-hanken-grotesk",
  title: "Hanken Grotesk",
  description: "A quiet sans in the classic manner, for agencies and portfolios.",
  category: "typography",
  keywords: ["grotesque", "agency", "portfolio", "body text"],
  font: {
    family: "Hanken Grotesk",
    import: "Hanken_Grotesk",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource-variable/hanken-grotesk",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Hanken+Grotesk",
  },
  about: {
    class: "sans",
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
    latinKb: 35,
    suits: "portfolios, agencies and body text",
    goesWith: [
      {
        font: "font-newsreader",
        for: "reading",
      },
    ],
    copyright:
      "Copyright 2021 The Hanken Grotesk Project Authors (https://github.com/marcologous/hanken-grotesk)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/hankengrotesk/OFL.txt",
  },
} as const satisfies Item;

import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-work-sans",
  title: "Work Sans",
  description: "A sans after early grotesques, tuned for body text from 14 to 48 px.",
  category: "typography",
  keywords: ["grotesque", "body text", "portfolio", "agency"],
  font: {
    family: "Work Sans",
    import: "Work_Sans",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource-variable/work-sans",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Work+Sans",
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
    latinKb: 50,
    suits: "body text at 14 to 48 px and portfolios",
    goesWith: [
      {
        font: "font-outfit",
        for: "headings",
      },
      {
        font: "font-bitter",
        for: "headings",
      },
    ],
    copyright:
      "Copyright 2019 The Work Sans Project Authors (https://github.com/weiweihuanghuang/Work-Sans)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/worksans/OFL.txt",
  },
} as const satisfies Item;

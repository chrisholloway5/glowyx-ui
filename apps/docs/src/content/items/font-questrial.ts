import type { Item } from "../item.ts";
import { noBold } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-questrial",
  title: "Questrial",
  description: "A light, circular sans in one weight, with a one-storey a.",
  category: "typography",
  keywords: ["geometric sans", "one weight", "minimal", "round"],
  notes: [noBold],
  font: {
    family: "Questrial",
    import: "Questrial",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource/questrial",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Questrial",
  },
  about: {
    class: "sans",
    scripts: ["Latin", "Vietnamese"],
    latinKb: 20,
    suits: "short texts, portfolios and captions",
    goesWith: [
      {
        font: "font-playfair-display",
        for: "headings",
      },
      {
        font: "font-lora",
        for: "reading",
      },
    ],
    copyright:
      "Copyright 2011 The Questrial Project Authors (https://github.com/googlefonts/questrial)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/questrial/OFL.txt",
  },
} as const satisfies Item;

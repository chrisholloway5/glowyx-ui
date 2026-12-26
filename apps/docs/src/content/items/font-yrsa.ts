import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-yrsa",
  title: "Yrsa",
  description: "A small-bodied serif for long reading in Central European languages.",
  category: "typography",
  keywords: ["czech", "polish", "news", "reading"],
  font: {
    family: "Yrsa",
    import: "Yrsa",
    variable: "--font-serif",
    fallback: "ui-serif, Georgia, serif",
    dependency: "@fontsource-variable/yrsa",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Yrsa",
  },
  about: {
    class: "serif",
    scripts: ["Latin", "Vietnamese"],
    axes: [
      {
        tag: "wght",
        min: 300,
        max: 700,
        default: 400,
      },
    ],
    italic: true,
    latinKb: 45,
    suits: "news and essays in Czech, Polish or Slovak",
    goesWith: [
      {
        font: "font-work-sans",
        for: "headings",
      },
      {
        font: "font-open-sans",
        for: "captions",
      },
    ],
    copyright:
      "Copyright 2015 The Yrsa-Rasa Project Authors (https://github.com/rosettatype/yrsa-rasa/)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/yrsa/OFL.txt",
  },
} as const satisfies Item;

import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-biorhyme",
  title: "BioRhyme",
  description: "A wide slab with a playful line, wider still along an axis.",
  category: "typography",
  keywords: ["wide slab", "expanded", "quirky", "science"],
  font: {
    family: "BioRhyme",
    import: "BioRhyme",
    variable: "--font-heading",
    fallback: "ui-serif, Georgia, serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource-variable/biorhyme",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/BioRhyme",
  },
  about: {
    class: "slab",
    scripts: ["Latin"],
    axes: [
      {
        tag: "wdth",
        min: 100,
        max: 125,
        default: 100,
      },
      {
        tag: "wght",
        min: 200,
        max: 800,
        default: 400,
      },
    ],
    axesCss: "wdth.css",
    latinKb: 30,
    suits: "large quotations, science and festivals",
    goesWith: [
      {
        font: "font-space-mono",
        for: "labels",
      },
      {
        font: "font-work-sans",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2016 The BioRhyme Project Authors (https://github.com/aoifemooney/makingbiorhyme)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/biorhyme/OFL.txt",
  },
} as const satisfies Item;

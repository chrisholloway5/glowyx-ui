import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-syne",
  title: "Syne",
  description: "An art-centre sans that turns very wide in its boldest weight.",
  category: "typography",
  keywords: ["art", "gallery", "wide", "music"],
  font: {
    family: "Syne",
    import: "Syne",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource-variable/syne",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Syne",
  },
  about: {
    class: "display",
    scripts: ["Latin", "Greek"],
    axes: [
      {
        tag: "wght",
        min: 400,
        max: 800,
        default: 400,
      },
    ],
    latinKb: 35,
    suits: "galleries, music and portfolios",
    goesWith: [
      {
        font: "font-work-sans",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2017 The Syne Project Authors (https://gitlab.com/bonjour-monde/fonderie/syne-typeface)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/syne/OFL.txt",
  },
} as const satisfies Item;

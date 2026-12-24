import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-doto",
  title: "Doto",
  description: "Letters made of dots, like a departure board, for clocks and big figures.",
  category: "typography",
  keywords: ["dot matrix", "led", "clock", "station display"],
  font: {
    family: "Doto",
    import: "Doto",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource-variable/doto",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Doto",
  },
  about: {
    class: "display",
    scripts: ["Latin"],
    axes: [
      {
        tag: "ROND",
        min: 0,
        max: 100,
        default: 0,
      },
      {
        tag: "wght",
        min: 100,
        max: 900,
        default: 400,
      },
    ],
    axesCss: "rond.css",
    latinKb: 5,
    suits: "figures, clocks and big technical titles",
    goesWith: [
      {
        font: "font-geist-mono",
        for: "text",
      },
    ],
    copyright: "Copyright 2024 The Doto Project Authors (https://github.com/oliverlalan/Doto)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/doto/OFL.txt",
  },
} as const satisfies Item;

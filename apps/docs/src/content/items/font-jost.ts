import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-jost",
  title: "Jost",
  description: "A geometric sans after the German ones of the 1920s, close to Futura.",
  category: "typography",
  keywords: ["futura alternative", "1920s", "geometric sans", "bauhaus"],
  font: {
    family: "Jost",
    import: "Jost",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource-variable/jost",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Jost",
  },
  about: {
    class: "sans",
    scripts: ["Latin", "Cyrillic"],
    axes: [
      {
        tag: "wght",
        min: 100,
        max: 900,
        default: 400,
      },
    ],
    italic: true,
    latinKb: 26,
    suits: "posters, fashion and architecture",
    goesWith: [
      {
        font: "font-eb-garamond",
        for: "reading",
      },
      {
        font: "font-lora",
        for: "reading",
      },
    ],
    copyright: "Copyright 2020 The Jost Project Authors (https://github.com/indestructible-type)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/jost/OFL.txt",
  },
} as const satisfies Item;

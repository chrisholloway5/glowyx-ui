import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-exo-2",
  title: "Exo 2",
  description: "A technical, slightly squared sans with an italic drawn for each weight.",
  category: "typography",
  keywords: ["futuristic", "technology", "sport", "games"],
  font: {
    family: "Exo 2",
    import: "Exo_2",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource-variable/exo-2",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Exo+2",
  },
  about: {
    class: "sans",
    scripts: ["Latin", "Cyrillic", "Vietnamese"],
    axes: [
      {
        tag: "wght",
        min: 100,
        max: 900,
        default: 400,
      },
    ],
    italic: true,
    latinKb: 43,
    suits: "technology, sport and games",
    goesWith: [
      {
        font: "font-open-sans",
        for: "text",
      },
      {
        font: "font-roboto-mono",
        for: "code",
      },
    ],
    copyright: "Copyright 2013 The Exo 2 Project Authors (https://github.com/googlefonts/Exo-2.0)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/exo2/OFL.txt",
  },
} as const satisfies Item;

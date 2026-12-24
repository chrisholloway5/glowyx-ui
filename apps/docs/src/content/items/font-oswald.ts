import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-oswald",
  title: "Oswald",
  description: "A narrow gothic in several weights, for news headlines and tight columns.",
  category: "typography",
  keywords: ["condensed", "news", "sport", "headline"],
  font: {
    family: "Oswald",
    import: "Oswald",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource-variable/oswald",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Oswald",
  },
  about: {
    class: "display",
    scripts: ["Latin", "Cyrillic", "Vietnamese"],
    axes: [
      {
        tag: "wght",
        min: 200,
        max: 700,
        default: 400,
      },
    ],
    latinKb: 28,
    suits: "news, sport and narrow columns",
    goesWith: [
      {
        font: "font-merriweather",
        for: "text",
      },
      {
        font: "font-source-sans-3",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2016 The Oswald Project Authors (https://github.com/googlefonts/OswaldFont)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/oswald/OFL.txt",
  },
} as const satisfies Item;

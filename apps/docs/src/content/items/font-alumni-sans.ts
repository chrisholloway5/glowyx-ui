import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-alumni-sans",
  title: "Alumni Sans",
  description: "A narrow family that began as Impact and thinned out to a hairline.",
  category: "typography",
  keywords: ["impact alternative", "condensed", "college", "poster"],
  font: {
    family: "Alumni Sans",
    import: "Alumni_Sans",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource-variable/alumni-sans",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Alumni+Sans",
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
    latinKb: 21,
    suits: "posters, college sport and thin large titles",
    goesWith: [
      {
        font: "font-work-sans",
        for: "text",
      },
      {
        font: "font-source-sans-3",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2015 The Alumni Sans Project Authors (https://github.com/googlefonts/alumni)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/alumnisans/OFL.txt",
  },
} as const satisfies Item;

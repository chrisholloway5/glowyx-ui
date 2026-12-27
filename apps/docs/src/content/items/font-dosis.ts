import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-dosis",
  title: "Dosis",
  description: "A narrow, round-ended sans, slim in its light weights.",
  category: "typography",
  keywords: ["rounded", "narrow", "thin", "recipe"],
  font: {
    family: "Dosis",
    import: "Dosis",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource-variable/dosis",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Dosis",
  },
  about: {
    class: "sans",
    scripts: ["Latin", "Vietnamese"],
    axes: [
      {
        tag: "wght",
        min: 200,
        max: 800,
        default: 400,
      },
    ],
    latinKb: 29,
    suits: "recipes, labels and light headings",
    goesWith: [
      {
        font: "font-open-sans",
        for: "text",
      },
      {
        font: "font-nunito",
        for: "text",
      },
    ],
    copyright: "Copyright 2011 The Dosis Project Authors (https://github.com/googlefonts/dosis-vf)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/dosis/OFL.txt",
  },
} as const satisfies Item;

import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-montserrat",
  title: "Montserrat",
  description: "A wide sans modelled on old signs in Buenos Aires, for headings and navigation.",
  category: "typography",
  keywords: ["headings", "signs", "geometric sans", "gotham alternative"],
  font: {
    family: "Montserrat",
    import: "Montserrat",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource-variable/montserrat",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Montserrat",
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
    latinKb: 38,
    suits: "headings, navigation and banners",
    goesWith: [
      {
        font: "font-merriweather",
        for: "body text",
      },
      {
        font: "font-source-sans-3",
        for: "body text",
      },
    ],
    copyright:
      "Copyright 2024 The Montserrat.Git Project Authors (https://github.com/JulietaUla/Montserrat.git)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/montserrat/OFL.txt",
  },
} as const satisfies Item;

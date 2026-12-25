import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-antonio",
  title: "Antonio",
  description: "Anton refined, with thin and regular weights as well as bold.",
  category: "typography",
  keywords: ["anton", "condensed", "poster", "thin"],
  font: {
    family: "Antonio",
    import: "Antonio",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource-variable/antonio",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Antonio",
  },
  about: {
    class: "sans",
    scripts: ["Latin"],
    axes: [
      {
        tag: "wght",
        min: 100,
        max: 700,
        default: 400,
      },
    ],
    latinKb: 26,
    suits: "tall headlines, sport and countdowns",
    goesWith: [
      {
        font: "font-work-sans",
        for: "text",
      },
      {
        font: "font-barlow",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2013 The Antonio Project Authors (https://github.com/googlefonts/antonioFont)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/antonio/OFL.txt",
  },
} as const satisfies Item;

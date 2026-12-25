import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-stick-no-bills",
  title: "Stick No Bills",
  description: "A narrow stencil for Sinhala and English, from a poster gallery in Galle.",
  category: "typography",
  keywords: ["sinhala font", "sri lanka", "stencil", "poster"],
  font: {
    family: "Stick No Bills",
    import: "Stick_No_Bills",
    variable: "--font-sinhala",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="si"], [lang|="si"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/stick-no-bills",
    subsets: ["sinhala", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Stick+No+Bills",
  },
  about: {
    class: "display",
    scripts: ["Sinhala", "Latin"],
    languages: ["si"],
    axes: [
      {
        tag: "wght",
        min: 200,
        max: 800,
        default: 400,
      },
    ],
    latinKb: 18,
    suits: "posters, travel and signs in Sinhala",
    goesWith: [
      {
        font: "font-yaldevi",
        for: "text",
      },
      {
        font: "font-noto-sans-sinhala",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2021 The Stick No Bills Project Authors (https://github.com/mooniak/stick-no-bills-font)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/sticknobills/OFL.txt",
  },
} as const satisfies Item;

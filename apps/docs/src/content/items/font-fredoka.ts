import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-fredoka",
  title: "Fredoka",
  description: "Big, round, cheerful letters for children's sites, with Hebrew too.",
  category: "typography",
  keywords: ["rounded", "children", "kids", "game", "hebrew"],
  font: {
    family: "Fredoka",
    import: "Fredoka",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource-variable/fredoka",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Fredoka",
  },
  about: {
    class: "display",
    scripts: ["Latin", "Hebrew"],
    axes: [
      {
        tag: "wdth",
        min: 75,
        max: 125,
        default: 100,
      },
      {
        tag: "wght",
        min: 300,
        max: 700,
        default: 400,
      },
    ],
    axesCss: "wdth.css",
    latinKb: 29,
    suits: "children, games and sweets",
    goesWith: [
      {
        font: "font-nunito",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2016 The Fredoka Project Authors (https://github.com/hafontia/Fredoka-One)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/fredoka/OFL.txt",
  },
} as const satisfies Item;

import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-gluten",
  title: "Gluten",
  description: "Round dough-like letters that lean left or right along an axis.",
  category: "typography",
  keywords: ["dough", "bouncy", "bakery", "kids", "slant"],
  font: {
    family: "Gluten",
    import: "Gluten",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource-variable/gluten",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Gluten",
  },
  about: {
    class: "display",
    scripts: ["Latin", "Vietnamese"],
    axes: [
      {
        tag: "slnt",
        min: -13,
        max: 13,
        default: 0,
      },
      {
        tag: "wght",
        min: 100,
        max: 900,
        default: 400,
      },
    ],
    axesCss: "slnt.css",
    latinKb: 48,
    suits: "bakeries, children's food and moving words",
    goesWith: [
      {
        font: "font-nunito",
        for: "text",
      },
      {
        font: "font-varela-round",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2020 The Gluten Project Authors (https://github.com/Etcetera-Type-Co/Gluten)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/gluten/OFL.txt",
  },
} as const satisfies Item;

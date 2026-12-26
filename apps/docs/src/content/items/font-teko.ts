import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-teko",
  title: "Teko",
  description: "A low, square headline face for Hindi and English, tight on the line.",
  category: "typography",
  keywords: ["hindi", "devanagari", "sport", "square", "scores"],
  font: {
    family: "Teko",
    import: "Teko",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource-variable/teko",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Teko",
  },
  about: {
    class: "sans",
    scripts: ["Latin", "Devanagari"],
    axes: [
      {
        tag: "wght",
        min: 300,
        max: 700,
        default: 400,
      },
    ],
    latinKb: 15,
    suits: "scores, sport and short headlines",
    goesWith: [
      {
        font: "font-mukta",
        for: "text",
      },
      {
        font: "font-roboto-condensed",
        for: "text",
      },
    ],
    copyright: "Copyright 2023 The Teko Project Authors (https://www.github.com/googlefonts/teko)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/teko/OFL.txt",
  },
} as const satisfies Item;

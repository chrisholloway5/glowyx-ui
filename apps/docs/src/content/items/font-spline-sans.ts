import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-spline-sans",
  title: "Spline Sans",
  description: "A slightly narrow grotesque made for controls, checkouts and short paragraphs.",
  category: "typography",
  keywords: ["checkout", "interface", "shop", "narrow"],
  font: {
    family: "Spline Sans",
    import: "Spline_Sans",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource-variable/spline-sans",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Spline+Sans",
  },
  about: {
    class: "sans",
    scripts: ["Latin"],
    axes: [
      {
        tag: "wght",
        min: 300,
        max: 700,
        default: 400,
      },
    ],
    latinKb: 57,
    suits: "checkouts, carts and forms",
    goesWith: [
      {
        font: "font-source-serif-4",
        for: "reading",
      },
      {
        font: "font-roboto-mono",
        for: "figures",
      },
    ],
    copyright:
      "Copyright 2021 The Spline Sans Project Authors (https://github.com/SorkinType/SplineSans)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/splinesans/OFL.txt",
  },
} as const satisfies Item;

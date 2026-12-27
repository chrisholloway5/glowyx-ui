import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-urbanist",
  title: "Urbanist",
  description: "A geometric sans built from simple shapes, light and open at large sizes.",
  category: "typography",
  keywords: ["geometric sans", "modern", "app", "landing page"],
  font: {
    family: "Urbanist",
    import: "Urbanist",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource-variable/urbanist",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Urbanist",
  },
  about: {
    class: "sans",
    scripts: ["Latin"],
    axes: [
      {
        tag: "wght",
        min: 100,
        max: 900,
        default: 400,
      },
    ],
    italic: true,
    latinKb: 27,
    suits: "landing pages, fashion and property sites",
    goesWith: [
      {
        font: "font-lora",
        for: "texts",
      },
      {
        font: "font-dm-sans",
        for: "dense tables",
      },
    ],
    copyright: "Copyright 2021 The Urbanist Project Authors (https://github.com/coreyhu/Urbanist)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/urbanist/OFL.txt",
  },
} as const satisfies Item;

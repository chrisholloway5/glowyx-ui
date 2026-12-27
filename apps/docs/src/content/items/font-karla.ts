import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-karla",
  title: "Karla",
  description: "A grotesque with a few odd corners, plain in text and lively in headings.",
  category: "typography",
  keywords: ["grotesque", "blog", "small brand", "quirky"],
  font: {
    family: "Karla",
    import: "Karla",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource-variable/karla",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Karla",
  },
  about: {
    class: "sans",
    scripts: ["Latin"],
    axes: [
      {
        tag: "wght",
        min: 200,
        max: 800,
        default: 400,
      },
    ],
    italic: true,
    latinKb: 33,
    suits: "blogs, small brands and forms",
    goesWith: [
      {
        font: "font-spectral",
        for: "reading",
      },
      {
        font: "font-space-mono",
        for: "labels",
      },
    ],
    copyright: "Copyright 2019 The Karla Project Authors (https://github.com/googlefonts/karla)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/karla/OFL.txt",
  },
} as const satisfies Item;

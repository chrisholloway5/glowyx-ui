import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-merriweather-sans",
  title: "Merriweather Sans",
  description:
    "The low-contrast partner of Merriweather, slightly narrow and strong in small text.",
  category: "typography",
  keywords: ["merriweather", "small text", "captions", "blog"],
  font: {
    family: "Merriweather Sans",
    import: "Merriweather_Sans",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource-variable/merriweather-sans",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Merriweather+Sans",
  },
  about: {
    class: "sans",
    scripts: ["Latin", "Vietnamese"],
    axes: [
      {
        tag: "wght",
        min: 300,
        max: 800,
        default: 400,
      },
    ],
    italic: true,
    latinKb: 41,
    suits: "captions, menus and notes beside Merriweather",
    goesWith: [
      {
        font: "font-merriweather",
        for: "reading",
      },
      {
        font: "font-roboto-mono",
        for: "code",
      },
    ],
    copyright:
      "Copyright 2019 The Merriweather Project Authors (https://github.com/SorkinType/Merriweather-Sans) with Reserved Font Name 'Merriweather' Merriweather is a trademark of Sorkin Type Co.",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/merriweathersans/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;

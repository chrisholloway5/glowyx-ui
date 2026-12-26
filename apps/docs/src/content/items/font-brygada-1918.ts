import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-brygada-1918",
  title: "Brygada 1918",
  description: "A forgotten Polish typeface, rebuilt from metal matrices found in a museum.",
  category: "typography",
  keywords: ["polish", "history", "revival", "cyrillic", "greek"],
  font: {
    family: "Brygada 1918",
    import: "Brygada_1918",
    variable: "--font-serif",
    fallback: "ui-serif, Georgia, serif",
    dependency: "@fontsource-variable/brygada-1918",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Brygada+1918",
  },
  about: {
    class: "serif",
    scripts: ["Latin", "Cyrillic", "Greek", "Vietnamese"],
    axes: [
      {
        tag: "wght",
        min: 400,
        max: 700,
        default: 400,
      },
    ],
    italic: true,
    latinKb: 24,
    suits: "history, archives and Polish literature",
    goesWith: [
      {
        font: "font-lato",
        for: "captions",
      },
      {
        font: "font-libre-franklin",
        for: "headings",
      },
    ],
    copyright:
      "Copyright 2020 The Brygada 1918 Project Authors (https://github.com/kosmynkab/Brygada-1918)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/brygada1918/OFL.txt",
  },
} as const satisfies Item;

import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-overpass",
  title: "Overpass",
  description: "A sans after the Highway Gothic of American road signs.",
  category: "typography",
  keywords: ["highway gothic", "road signs", "interstate alternative", "transport"],
  font: {
    family: "Overpass",
    import: "Overpass",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource-variable/overpass",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Overpass",
  },
  about: {
    class: "sans",
    scripts: ["Latin", "Cyrillic", "Vietnamese"],
    axes: [
      {
        tag: "wght",
        min: 100,
        max: 900,
        default: 400,
      },
    ],
    italic: true,
    latinKb: 38,
    suits: "transport, maps and short labels",
    goesWith: [
      {
        font: "font-bitter",
        for: "reading",
      },
      {
        font: "font-roboto-mono",
        for: "code",
      },
    ],
    copyright:
      "Copyright 2021 The Overpass Project Authors (https://github.com/RedHatOfficial/Overpass)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/overpass/OFL.txt",
  },
} as const satisfies Item;

import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-familjen-grotesk",
  title: "Familjen Grotesk",
  description: "A Stockholm grotesque with notches that keep small text clear.",
  category: "typography",
  keywords: ["ink traps", "swedish", "grotesque", "studio"],
  font: {
    family: "Familjen Grotesk",
    import: "Familjen_Grotesk",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource-variable/familjen-grotesk",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Familjen+Grotesk",
  },
  about: {
    class: "sans",
    scripts: ["Latin", "Vietnamese"],
    axes: [
      {
        tag: "wght",
        min: 400,
        max: 700,
        default: 400,
      },
    ],
    italic: true,
    latinKb: 18,
    suits: "studios, culture and captions",
    goesWith: [
      {
        font: "font-newsreader",
        for: "reading",
      },
      {
        font: "font-space-mono",
        for: "labels",
      },
    ],
    copyright:
      "Copyright 2021 The Familjen Grotesk Project Authors (https://github.com/Familjen-Sthlm/Familjen-Grotesk)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/familjengrotesk/OFL.txt",
  },
} as const satisfies Item;

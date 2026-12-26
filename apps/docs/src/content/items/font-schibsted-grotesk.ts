import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-schibsted-grotesk",
  title: "Schibsted Grotesk",
  description: "A Norwegian media group's sans, drawn for news apps and their controls.",
  category: "typography",
  keywords: ["news app", "media", "norwegian", "interface"],
  font: {
    family: "Schibsted Grotesk",
    import: "Schibsted_Grotesk",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource-variable/schibsted-grotesk",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Schibsted+Grotesk",
  },
  about: {
    class: "sans",
    scripts: ["Latin"],
    axes: [
      {
        tag: "wght",
        min: 400,
        max: 900,
        default: 400,
      },
    ],
    italic: true,
    latinKb: 46,
    suits: "news sites, newsletters and media players",
    goesWith: [
      {
        font: "font-newsreader",
        for: "reading",
      },
      {
        font: "font-source-serif-4",
        for: "reading",
      },
    ],
    copyright:
      "Copyright 2023 The Schibsted-Grotesk Project Authors (https://github.com/schibsted/schibsted-grotesk)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/schibstedgrotesk/OFL.txt",
  },
} as const satisfies Item;

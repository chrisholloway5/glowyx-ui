import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-tektur",
  title: "Tektur",
  description: "An eight-cornered face with rectangular counters, in three alphabets.",
  category: "typography",
  keywords: ["octagonal", "robot", "cyrillic", "greek", "game"],
  font: {
    family: "Tektur",
    import: "Tektur",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource-variable/tektur",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Tektur",
  },
  about: {
    class: "display",
    scripts: ["Latin", "Cyrillic", "Greek", "Vietnamese"],
    axes: [
      {
        tag: "wdth",
        min: 75,
        max: 100,
        default: 100,
      },
      {
        tag: "wght",
        min: 400,
        max: 900,
        default: 400,
      },
    ],
    axesCss: "wdth.css",
    latinKb: 11,
    suits: "games, robotics and events in Cyrillic or Greek",
    goesWith: [
      {
        font: "font-exo-2",
        for: "text",
      },
      {
        font: "font-kode-mono",
        for: "labels",
      },
    ],
    copyright: "Copyright 2023 The Tektur Project Authors (https://www.github.com/hyvyys/Tektur)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/tektur/OFL.txt",
  },
} as const satisfies Item;

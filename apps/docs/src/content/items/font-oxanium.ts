import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-oxanium",
  title: "Oxanium",
  description: "A square face with cut corners, for scoreboards and head-up displays.",
  category: "typography",
  keywords: ["hud", "scoreboard", "spaceship", "game", "square"],
  font: {
    family: "Oxanium",
    import: "Oxanium",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource-variable/oxanium",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Oxanium",
  },
  about: {
    class: "display",
    scripts: ["Latin"],
    axes: [
      {
        tag: "wght",
        min: 200,
        max: 800,
        default: 400,
      },
    ],
    latinKb: 14,
    suits: "game interfaces, scores and timers",
    goesWith: [
      {
        font: "font-saira",
        for: "text",
      },
      {
        font: "font-share-tech-mono",
        for: "readouts",
      },
    ],
    copyright: "Copyright 2019 The Oxanium Project Authors (https://github.com/sevmeyer/oxanium)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/oxanium/OFL.txt",
  },
} as const satisfies Item;

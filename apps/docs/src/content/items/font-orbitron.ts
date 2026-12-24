import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-orbitron",
  title: "Orbitron",
  description: "Squared, futuristic letters for games, clocks and control rooms.",
  category: "typography",
  keywords: ["science fiction", "futuristic", "game", "space"],
  font: {
    family: "Orbitron",
    import: "Orbitron",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource-variable/orbitron",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Orbitron",
  },
  about: {
    class: "display",
    scripts: ["Latin"],
    axes: [
      {
        tag: "wght",
        min: 400,
        max: 900,
        default: 400,
      },
    ],
    latinKb: 12,
    suits: "games, clocks and science fiction",
    goesWith: [
      {
        font: "font-inter",
        for: "text",
      },
    ],
    copyright:
      'Copyright 2018 The Orbitron Project Authors (https://github.com/theleagueof/orbitron), with Reserved Font Name: "Orbitron"',
    licenceText: "https://github.com/google/fonts/blob/main/ofl/orbitron/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;

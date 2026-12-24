import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-atkinson-hyperlegible-next",
  title: "Atkinson Hyperlegible Next",
  description: "Letters kept hard to mix up, drawn with the Braille Institute for low vision.",
  category: "typography",
  keywords: ["accessible font", "low vision", "legibility", "dyslexia", "public service"],
  font: {
    family: "Atkinson Hyperlegible Next",
    import: "Atkinson_Hyperlegible_Next",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource-variable/atkinson-hyperlegible-next",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Atkinson+Hyperlegible+Next",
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
    latinKb: 34,
    suits: "public services, health and any text that everyone must be able to read",
    goesWith: [
      {
        font: "font-atkinson-hyperlegible-mono",
        for: "codes",
      },
    ],
    copyright:
      "Copyright 2020-2024 The Atkinson Hyperlegible Next Project Authors (https://github.com/googlefonts/atkinson-hyperlegible-next)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/atkinsonhyperlegiblenext/OFL.txt",
  },
} as const satisfies Item;

import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-lexend",
  title: "Lexend",
  description: "A widely spaced sans designed to make short texts easier to read.",
  category: "typography",
  keywords: ["readability", "accessible font", "education", "dyslexia"],
  font: {
    family: "Lexend",
    import: "Lexend",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource-variable/lexend",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Lexend",
  },
  about: {
    class: "sans",
    scripts: ["Latin", "Vietnamese"],
    axes: [
      {
        tag: "wght",
        min: 100,
        max: 900,
        default: 400,
      },
    ],
    latinKb: 39,
    suits: "learning, large labels and reading apps",
    goesWith: [
      {
        font: "font-atkinson-hyperlegible-next",
        for: "body text",
      },
    ],
    copyright:
      "Copyright 2018 The Lexend Project Authors (https://github.com/googlefonts/lexend), with Reserved Font Name “RevReading Lexend”.",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/lexend/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;

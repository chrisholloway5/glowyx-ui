import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-nunito-sans",
  title: "Nunito Sans",
  description: "The plain-ended sister of Nunito, for longer texts under its rounded titles.",
  category: "typography",
  keywords: ["nunito", "friendly", "body text", "education"],
  font: {
    family: "Nunito Sans",
    import: "Nunito_Sans",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource-variable/nunito-sans",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Nunito+Sans",
  },
  about: {
    class: "sans",
    scripts: ["Latin", "Cyrillic", "Vietnamese"],
    axes: [
      {
        tag: "YTLC",
        min: 440,
        max: 540,
        default: 500,
      },
      {
        tag: "opsz",
        min: 6,
        max: 12,
        default: 12,
      },
      {
        tag: "wdth",
        min: 75,
        max: 125,
        default: 100,
      },
      {
        tag: "wght",
        min: 200,
        max: 1000,
        default: 400,
      },
    ],
    axesCss: "full.css",
    italic: true,
    latinKb: 32,
    suits: "long texts on pages with Nunito titles, learning and health",
    goesWith: [
      {
        font: "font-nunito",
        for: "headings",
      },
      {
        font: "font-lora",
        for: "reading",
      },
    ],
    copyright:
      "Copyright 2016 The Nunito Sans Project Authors (https://github.com/Fonthausen/NunitoSans)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/nunitosans/OFL.txt",
  },
} as const satisfies Item;

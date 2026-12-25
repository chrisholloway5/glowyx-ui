import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-radio-canada",
  title: "Radio Canada",
  description: "A humanist sans of a public broadcaster, with signs for Indigenous languages.",
  category: "typography",
  keywords: ["broadcaster", "canada", "indigenous languages", "news"],
  font: {
    family: "Radio Canada",
    import: "Radio_Canada",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource-variable/radio-canada",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Radio+Canada",
  },
  about: {
    class: "sans",
    scripts: ["Latin", "Canadian syllabics", "Vietnamese"],
    axes: [
      {
        tag: "wdth",
        min: 75,
        max: 100,
        default: 100,
      },
      {
        tag: "wght",
        min: 300,
        max: 700,
        default: 400,
      },
    ],
    axesCss: "wdth.css",
    italic: true,
    latinKb: 25,
    suits: "news, broadcasting and sites with Canada's Indigenous languages",
    goesWith: [
      {
        font: "font-newsreader",
        for: "reading",
      },
      {
        font: "font-roboto-mono",
        for: "code",
      },
    ],
    copyright:
      "Copyright 2019 The Radio-Canada Project Authors (https://github.com/cbcrc/radiocanadafonts)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/radiocanada/OFL.txt",
  },
} as const satisfies Item;

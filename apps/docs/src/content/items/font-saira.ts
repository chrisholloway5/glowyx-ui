import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-saira",
  title: "Saira",
  description: "A squared sans that sets from half its normal width to a quarter more.",
  category: "typography",
  keywords: ["squared", "sport", "condensed", "motor racing"],
  font: {
    family: "Saira",
    import: "Saira",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource-variable/saira",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Saira",
  },
  about: {
    class: "sans",
    scripts: ["Latin", "Vietnamese"],
    axes: [
      {
        tag: "wdth",
        min: 50,
        max: 125,
        default: 100,
      },
      {
        tag: "wght",
        min: 100,
        max: 900,
        default: 400,
      },
    ],
    axesCss: "wdth.css",
    italic: true,
    latinKb: 34,
    suits: "sport, scores and headings of any width",
    goesWith: [
      {
        font: "font-open-sans",
        for: "text",
      },
      {
        font: "font-roboto-mono",
        for: "figures",
      },
    ],
    copyright: "Copyright 2020 The Saira Project Authors (https://github.com/Omnibus-Type/Saira)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/saira/OFL.txt",
  },
} as const satisfies Item;

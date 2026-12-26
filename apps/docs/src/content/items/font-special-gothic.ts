import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-special-gothic",
  title: "Special Gothic",
  description: "A raw American gothic that runs from condensed to expanded.",
  category: "typography",
  keywords: ["gothic", "grotesque", "poster", "agency"],
  font: {
    family: "Special Gothic",
    import: "Special_Gothic",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource-variable/special-gothic",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Special+Gothic",
  },
  about: {
    class: "sans",
    scripts: ["Latin"],
    axes: [
      {
        tag: "wdth",
        min: 75,
        max: 125,
        default: 100,
      },
      {
        tag: "wght",
        min: 400,
        max: 700,
        default: 400,
      },
    ],
    axesCss: "wdth.css",
    latinKb: 31,
    suits: "agencies, posters and tight headlines",
    goesWith: [
      {
        font: "font-work-sans",
        for: "long texts",
      },
      {
        font: "font-newsreader",
        for: "reading",
      },
    ],
    copyright:
      "Copyright 2023 The Special Gothic Project Authors (https://github.com/AlistairMcCready/Special-Gothic/)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/specialgothic/OFL.txt",
  },
} as const satisfies Item;

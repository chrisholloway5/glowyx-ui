import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-anybody",
  title: "Anybody",
  description: "A 1990s square sans that stretches from ultra-narrow to extra-wide.",
  category: "typography",
  keywords: ["eurostile alternative", "1990s", "square", "stretch"],
  font: {
    family: "Anybody",
    import: "Anybody",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource-variable/anybody",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Anybody",
  },
  about: {
    class: "sans",
    scripts: ["Latin", "Vietnamese"],
    axes: [
      {
        tag: "wdth",
        min: 50,
        max: 150,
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
    latinKb: 23,
    suits: "moving headlines, music and events",
    goesWith: [
      {
        font: "font-work-sans",
        for: "text",
      },
      {
        font: "font-space-mono",
        for: "labels",
      },
    ],
    copyright:
      "Copyright 2020 The Anybody Project Authors (https://github.com/Etcetera-Type-Co/Anybody)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/anybody/OFL.txt",
  },
} as const satisfies Item;

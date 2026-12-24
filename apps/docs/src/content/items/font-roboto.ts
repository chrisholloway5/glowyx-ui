import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-roboto",
  title: "Roboto",
  description: "Android's sans, with enough weights and widths for a whole app.",
  category: "typography",
  keywords: ["android", "material design", "app", "system font"],
  font: {
    family: "Roboto",
    import: "Roboto",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource-variable/roboto",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Roboto",
  },
  about: {
    class: "sans",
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
        min: 100,
        max: 900,
        default: 400,
      },
    ],
    axesCss: "wdth.css",
    italic: true,
    latinKb: 43,
    suits: "apps that should feel like the system's own",
    goesWith: [
      {
        font: "font-roboto-slab",
        for: "headings",
      },
      {
        font: "font-roboto-mono",
        for: "code",
      },
    ],
    copyright:
      "Copyright 2011 The Roboto Project Authors (https://github.com/googlefonts/roboto-classic)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/roboto/OFL.txt",
  },
} as const satisfies Item;

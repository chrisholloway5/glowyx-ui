import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-kantumruy-pro",
  title: "Kantumruy Pro",
  description: "A modern Khmer sans, seen on many Cambodian brands.",
  category: "typography",
  keywords: ["khmer font", "cambodia", "brand", "app"],
  font: {
    family: "Kantumruy Pro",
    import: "Kantumruy_Pro",
    variable: "--font-khmer",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="km"], [lang|="km"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/kantumruy-pro",
    subsets: ["khmer", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Kantumruy+Pro",
  },
  about: {
    class: "sans",
    scripts: ["Khmer", "Latin"],
    languages: ["km"],
    axes: [
      {
        tag: "wght",
        min: 100,
        max: 700,
        default: 400,
      },
    ],
    italic: true,
    latinKb: 33,
    suits: "brands, apps and sites in Khmer",
    goesWith: [
      {
        font: "font-battambang",
        for: "reading",
      },
      {
        font: "font-noto-serif-khmer",
        for: "reading",
      },
    ],
    copyright:
      "Copyright 2022 The Kantumruy Pro Project Authors (https://github.com/googlefonts/kantumruy)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/kantumruypro/OFL.txt",
  },
} as const satisfies Item;

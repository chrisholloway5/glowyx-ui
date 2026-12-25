import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-barlow",
  title: "Barlow",
  description:
    "A slightly rounded grotesque that takes after California's car plates and road signs.",
  category: "typography",
  keywords: ["california", "road signs", "din alternative", "dashboard"],
  font: {
    family: "Barlow",
    import: "Barlow",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource/barlow",
    weights: ["400", "500", "600", "700"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Barlow",
  },
  about: {
    class: "sans",
    scripts: ["Latin", "Vietnamese"],
    italic: true,
    latinKb: 21,
    suits: "dashboards, transport and sport",
    goesWith: [
      {
        font: "font-roboto-slab",
        for: "headings",
      },
      {
        font: "font-source-serif-4",
        for: "reading",
      },
    ],
    copyright: "Copyright 2017 The Barlow Project Authors (https://github.com/jpt/barlow)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/barlow/OFL.txt",
  },
} as const satisfies Item;

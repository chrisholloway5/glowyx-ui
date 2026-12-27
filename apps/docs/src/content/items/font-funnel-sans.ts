import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-funnel-sans",
  title: "Funnel Sans",
  description: "A text sans whose corners alternate between square and round.",
  category: "typography",
  keywords: ["data", "analytics", "startup", "modern"],
  font: {
    family: "Funnel Sans",
    import: "Funnel_Sans",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource-variable/funnel-sans",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Funnel+Sans",
  },
  about: {
    class: "sans",
    scripts: ["Latin"],
    axes: [
      {
        tag: "wght",
        min: 300,
        max: 800,
        default: 400,
      },
    ],
    italic: true,
    latinKb: 17,
    suits: "analytics, data products and start pages",
    goesWith: [
      {
        font: "font-newsreader",
        for: "reading",
      },
      {
        font: "font-geist-mono",
        for: "figures",
      },
    ],
    copyright: "Copyright 2024 The Funnel Project Authors (https://github.com/Dicotype/Funnel)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/funnelsans/OFL.txt",
  },
} as const satisfies Item;

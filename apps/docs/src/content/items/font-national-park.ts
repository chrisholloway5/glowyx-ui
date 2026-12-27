import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-national-park",
  title: "National Park",
  description: "Letters after the routed wooden signs of America's national parks.",
  category: "typography",
  keywords: ["wooden signs", "outdoors", "hiking", "park"],
  font: {
    family: "National Park",
    import: "National_Park",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource-variable/national-park",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/National+Park",
  },
  about: {
    class: "sans",
    scripts: ["Latin", "Vietnamese"],
    axes: [
      {
        tag: "wght",
        min: 200,
        max: 800,
        default: 400,
      },
    ],
    latinKb: 38,
    suits: "parks, trails and outdoor shops",
    goesWith: [
      {
        font: "font-bitter",
        for: "reading",
      },
      {
        font: "font-zilla-slab",
        for: "headings",
      },
    ],
    copyright:
      "Copyright 2025 The National Park Project Authors (https://github.com/benhoepner/National-Park)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/nationalpark/OFL.txt",
  },
} as const satisfies Item;

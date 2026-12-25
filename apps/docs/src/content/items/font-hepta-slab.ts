import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-hepta-slab",
  title: "Hepta Slab",
  description: "A 19th-century antique slab, from hairline to very heavy.",
  category: "typography",
  keywords: ["antique", "wood type", "hairline", "headings"],
  font: {
    family: "Hepta Slab",
    import: "Hepta_Slab",
    variable: "--font-serif",
    fallback: "ui-serif, Georgia, serif",
    dependency: "@fontsource-variable/hepta-slab",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Hepta+Slab",
  },
  about: {
    class: "slab",
    scripts: ["Latin", "Vietnamese"],
    axes: [
      {
        tag: "wght",
        min: 1,
        max: 900,
        default: 400,
      },
    ],
    latinKb: 78,
    suits: "headings in very thin or very heavy weights",
    goesWith: [
      {
        font: "font-karla",
        for: "text",
      },
      {
        font: "font-work-sans",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2018 The Hepta Slab Project Authors (https://github.com/mjlagattuta/Hepta-Slab)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/heptaslab/OFL.txt",
  },
} as const satisfies Item;

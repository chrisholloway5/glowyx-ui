import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-red-hat-display",
  title: "Red Hat Display",
  description: "The headline cut of Red Hat's sans, wide and round with tight spacing.",
  category: "typography",
  keywords: ["red hat", "geometric sans", "brand", "launch"],
  font: {
    family: "Red Hat Display",
    import: "Red_Hat_Display",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource-variable/red-hat-display",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Red+Hat+Display",
  },
  about: {
    class: "sans",
    scripts: ["Latin"],
    axes: [
      {
        tag: "wght",
        min: 300,
        max: 900,
        default: 400,
      },
    ],
    italic: true,
    latinKb: 30,
    suits: "headlines over Red Hat Text",
    goesWith: [
      {
        font: "font-red-hat-text",
        for: "text",
      },
      {
        font: "font-red-hat-mono",
        for: "code",
      },
    ],
    copyright:
      "Copyright 2024 The Red Hat Project Authors (https://github.com/RedHatOfficial/RedHatFont)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/redhatdisplay/OFL.txt",
  },
} as const satisfies Item;

import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-red-hat-text",
  title: "Red Hat Text",
  description: "The text cut of Red Hat's brand sans, with open shapes for small sizes.",
  category: "typography",
  keywords: ["red hat", "open source", "enterprise", "documentation"],
  font: {
    family: "Red Hat Text",
    import: "Red_Hat_Text",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource-variable/red-hat-text",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Red+Hat+Text",
  },
  about: {
    class: "sans",
    scripts: ["Latin"],
    axes: [
      {
        tag: "wght",
        min: 300,
        max: 700,
        default: 400,
      },
    ],
    italic: true,
    latinKb: 29,
    suits: "documentation and enterprise products",
    goesWith: [
      {
        font: "font-source-serif-4",
        for: "reading",
      },
      {
        font: "font-source-code-pro",
        for: "code",
      },
    ],
    copyright:
      "Copyright 2024 The Red Hat Project Authors (https://github.com/RedHatOfficial/RedHatFont)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/redhattext/OFL.txt",
  },
} as const satisfies Item;

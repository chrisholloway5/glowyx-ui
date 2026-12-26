import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-red-hat-mono",
  title: "Red Hat Mono",
  description: "Red Hat's fixed-width face, whose round shapes match its brand sans.",
  category: "typography",
  keywords: ["red hat", "code font", "open source", "documentation"],
  font: {
    family: "Red Hat Mono",
    import: "Red_Hat_Mono",
    variable: "--font-mono",
    fallback: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
    selector: "code, kbd, pre, samp",
    dependency: "@fontsource-variable/red-hat-mono",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Red+Hat+Mono",
  },
  about: {
    class: "mono",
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
    latinKb: 22,
    suits: "commands and code in documentation",
    goesWith: [
      {
        font: "font-red-hat-text",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2024 The Red Hat Project Authors (https://github.com/RedHatOfficial/RedHatFont)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/redhatmono/OFL.txt",
  },
} as const satisfies Item;

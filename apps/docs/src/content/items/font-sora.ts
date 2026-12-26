import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-sora",
  title: "Sora",
  description: "A wide sans with a high x-height, drawn for a Japanese technology project.",
  category: "typography",
  keywords: ["technology", "blockchain", "wide sans", "crypto"],
  font: {
    family: "Sora",
    import: "Sora",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource-variable/sora",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Sora",
  },
  about: {
    class: "sans",
    scripts: ["Latin"],
    axes: [
      {
        tag: "wght",
        min: 100,
        max: 800,
        default: 400,
      },
    ],
    latinKb: 33,
    suits: "technology, wallets and start pages",
    goesWith: [
      {
        font: "font-inter",
        for: "long texts",
      },
      {
        font: "font-jetbrains-mono",
        for: "code",
      },
    ],
    copyright: "Copyright 2019 The Sora Project Authors (https://github.com/sora-xor/sora-font)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/sora/OFL.txt",
  },
} as const satisfies Item;

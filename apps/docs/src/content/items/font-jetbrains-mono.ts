import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-jetbrains-mono",
  title: "JetBrains Mono",
  description: "A code font with tall small letters, so code stays legible at small sizes.",
  category: "typography",
  keywords: ["code font", "programming", "editor", "terminal"],
  font: {
    family: "JetBrains Mono",
    import: "JetBrains_Mono",
    variable: "--font-mono",
    fallback: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
    selector: "code, kbd, pre, samp",
    dependency: "@fontsource-variable/jetbrains-mono",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/JetBrains+Mono",
  },
  about: {
    class: "mono",
    scripts: ["Latin", "Cyrillic", "Greek", "Vietnamese"],
    axes: [
      {
        tag: "wght",
        min: 100,
        max: 800,
        default: 400,
      },
    ],
    italic: true,
    latinKb: 40,
    suits: "code blocks, editors and terminals",
    goesWith: [
      {
        font: "font-inter",
        for: "the interface",
      },
    ],
    copyright:
      "Copyright 2020 The JetBrains Mono Project Authors (https://github.com/JetBrains/JetBrainsMono)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/jetbrainsmono/OFL.txt",
  },
} as const satisfies Item;

import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-outfit",
  title: "Outfit",
  description: "A geometric sans with a calm rhythm, for wordmarks and landing pages.",
  category: "typography",
  keywords: ["geometric sans", "logo", "brand", "headings"],
  font: {
    family: "Outfit",
    import: "Outfit",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource-variable/outfit",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Outfit",
  },
  about: {
    class: "sans",
    scripts: ["Latin"],
    axes: [
      {
        tag: "wght",
        min: 100,
        max: 900,
        default: 400,
      },
    ],
    latinKb: 32,
    suits: "headings, wordmarks and landing pages",
    goesWith: [
      {
        font: "font-work-sans",
        for: "body text",
      },
    ],
    copyright:
      "Copyright 2021 The Outfit Project Authors (https://github.com/Outfitio/Outfit-Fonts)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/outfit/OFL.txt",
  },
} as const satisfies Item;

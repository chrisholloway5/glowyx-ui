import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-space-grotesk",
  title: "Space Grotesk",
  description: "A quirky, technical sans that grew out of Space Mono.",
  category: "typography",
  keywords: ["technology", "quirky", "web3", "headings"],
  font: {
    family: "Space Grotesk",
    import: "Space_Grotesk",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource-variable/space-grotesk",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Space+Grotesk",
  },
  about: {
    class: "sans",
    scripts: ["Latin", "Vietnamese"],
    axes: [
      {
        tag: "wght",
        min: 300,
        max: 700,
        default: 400,
      },
    ],
    latinKb: 22,
    suits: "technology, headings and small brands",
    goesWith: [
      {
        font: "font-space-mono",
        for: "code",
      },
      {
        font: "font-inter",
        for: "long texts",
      },
    ],
    copyright:
      "Copyright 2020 The Space Grotesk Project Authors (https://github.com/floriankarsten/space-grotesk)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/spacegrotesk/OFL.txt",
  },
} as const satisfies Item;

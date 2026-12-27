import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-parkinsans",
  title: "Parkinsans",
  description: "A geometric sans with quirks, drawn for a British charity.",
  category: "typography",
  keywords: ["charity", "health", "geometric sans", "friendly"],
  font: {
    family: "Parkinsans",
    import: "Parkinsans",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource-variable/parkinsans",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Parkinsans",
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
    latinKb: 28,
    suits: "charities, health and community sites",
    goesWith: [
      {
        font: "font-open-sans",
        for: "long texts",
      },
      {
        font: "font-atkinson-hyperlegible-next",
        for: "long texts",
      },
    ],
    copyright:
      "Copyright 2024 The Parkinsans Project Authors (https://github.com/redstonedesign/parkinsans)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/parkinsans/OFL.txt",
  },
} as const satisfies Item;

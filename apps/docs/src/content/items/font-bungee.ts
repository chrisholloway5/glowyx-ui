import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-bungee",
  title: "Bungee",
  description: "City-sign capitals that can also be stacked one above the other.",
  category: "typography",
  keywords: ["sign", "vertical", "city", "neon", "one weight"],
  notes: [oneWeight],
  font: {
    family: "Bungee",
    import: "Bungee",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/bungee",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Bungee",
  },
  about: {
    class: "display",
    scripts: ["Latin", "Vietnamese"],
    latinKb: 13,
    suits: "shop signs, night markets and vertical words",
    goesWith: [
      {
        font: "font-work-sans",
        for: "text",
      },
      {
        font: "font-overpass",
        for: "text",
      },
    ],
    copyright: "Copyright 2023 The Bungee Project Authors (https://github.com/djrrb/Bungee)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/bungee/OFL.txt",
  },
} as const satisfies Item;

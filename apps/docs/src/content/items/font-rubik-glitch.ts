import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-rubik-glitch",
  title: "Rubik Glitch",
  description: "Rubik torn sideways into strips, like a broken video signal.",
  category: "typography",
  keywords: ["glitch", "broken", "cyberpunk", "video", "hebrew", "one weight"],
  notes: [oneWeight],
  font: {
    family: "Rubik Glitch",
    import: "Rubik_Glitch",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/rubik-glitch",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Rubik+Glitch",
  },
  about: {
    class: "display",
    scripts: ["Latin", "Cyrillic", "Hebrew"],
    latinKb: 73,
    suits: "error pages, horror and electronic music",
    goesWith: [
      {
        font: "font-rubik",
        for: "text",
      },
      {
        font: "font-space-mono",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2020 The Rubik Filtered Project Authors (https://https://github.com/NaN-xyz/Rubik-Filtered)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/rubikglitch/OFL.txt",
  },
} as const satisfies Item;

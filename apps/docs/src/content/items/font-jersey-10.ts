import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-jersey-10",
  title: "Jersey 10",
  description: "A sporty pixel face that can be knitted, ten stitches to a capital.",
  category: "typography",
  keywords: ["knitting", "pixel font", "sport", "jersey", "one weight"],
  notes: [oneWeight],
  font: {
    family: "Jersey 10",
    import: "Jersey_10",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/jersey-10",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Jersey+10",
  },
  about: {
    class: "display",
    scripts: ["Latin"],
    latinKb: 13,
    suits: "knitting charts, sport and retro scores",
    goesWith: [
      {
        font: "font-space-mono",
        for: "text",
      },
      {
        font: "font-work-sans",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2023 The Soft Type Project Authors (https://github.com/scfried/soft-type-jersey)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/jersey10/OFL.txt",
  },
} as const satisfies Item;

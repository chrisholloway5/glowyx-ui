import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-micro-5",
  title: "Micro 5",
  description: "A five-stitch alphabet for knitters, about as small as letters can get.",
  category: "typography",
  keywords: ["knitting", "pixel font", "tiny", "cross stitch", "one weight"],
  notes: [oneWeight],
  font: {
    family: "Micro 5",
    import: "Micro_5",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/micro-5",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Micro+5",
  },
  about: {
    class: "display",
    scripts: ["Latin"],
    latinKb: 8,
    suits: "knitting patterns, tiny labels and badges",
    goesWith: [
      {
        font: "font-jersey-10",
        for: "headings",
      },
      {
        font: "font-space-mono",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2023 The Soft Type Project Authors (https://github.com/scfried/soft-type-micro)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/micro5/OFL.txt",
  },
} as const satisfies Item;

import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-gloock",
  title: "Gloock",
  description: "A newspaper headline serif with heavy stems and thin joints.",
  category: "typography",
  keywords: ["newspaper", "headline", "high contrast", "one weight"],
  notes: [oneWeight],
  font: {
    family: "Gloock",
    import: "Gloock",
    variable: "--font-heading",
    fallback: "ui-serif, Georgia, serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/gloock",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Gloock",
  },
  about: {
    class: "serif",
    scripts: ["Latin"],
    latinKb: 25,
    suits: "newspapers, magazines and opinion pages",
    goesWith: [
      {
        font: "font-source-serif-4",
        for: "text",
      },
      {
        font: "font-work-sans",
        for: "text",
      },
    ],
    copyright: "Copyright 2022 The Gloock Project Authors (https://github.com/duartp/gloock)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/gloock/OFL.txt",
  },
} as const satisfies Item;

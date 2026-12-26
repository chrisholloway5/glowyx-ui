import type { Item } from "../item.ts";
import { noBold } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-didact-gothic",
  title: "Didact Gothic",
  description: "Letters in the shapes that primary schools teach, with a one-storey a.",
  category: "typography",
  keywords: ["school", "learning to read", "literacy", "one weight"],
  notes: [noBold],
  font: {
    family: "Didact Gothic",
    import: "Didact_Gothic",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource/didact-gothic",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Didact+Gothic",
  },
  about: {
    class: "sans",
    scripts: ["Latin", "Cyrillic", "Greek"],
    latinKb: 17,
    suits: "reading exercises and teaching material",
    goesWith: [
      {
        font: "font-andika",
        for: "bold words",
      },
      {
        font: "font-lexend",
        for: "headings",
      },
    ],
    copyright: "Copyright (c) 2009, 2010, 2011 Daniel Johnson (<il.basso.buffo@gmail.com>).",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/didactgothic/OFL.txt",
  },
} as const satisfies Item;

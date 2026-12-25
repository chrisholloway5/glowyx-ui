import type { Item } from "../item.ts";
import { noBold } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-abeezee",
  title: "ABeeZee",
  description: "A sans for children who learn to read, with an italic that leads to handwriting.",
  category: "typography",
  keywords: ["children", "learning to read", "school", "kids"],
  notes: [noBold],
  font: {
    family: "ABeeZee",
    import: "ABeeZee",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource/abeezee",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/ABeeZee",
  },
  about: {
    class: "sans",
    scripts: ["Latin"],
    italic: true,
    latinKb: 17,
    suits: "picture books, primers and school apps",
    goesWith: [
      {
        font: "font-playwrite-us-modern",
        for: "writing exercises",
      },
      {
        font: "font-fredoka",
        for: "headings",
      },
    ],
    copyright:
      "Copyright 2011 The ABeeZee Project Authors (https://github.com/googlefonts/abeezee), with Reserved Font Name 'ABeeZee'",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/abeezee/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;

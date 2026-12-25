import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-sixtyfour",
  title: "Sixtyfour",
  description: "Home-computer letters of 1982 with the scan lines of a tube screen.",
  category: "typography",
  keywords: ["commodore 64", "scan lines", "crt", "retro computer", "one weight"],
  notes: [oneWeight],
  font: {
    family: "Sixtyfour",
    import: "Sixtyfour",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/sixtyfour",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Sixtyfour",
  },
  about: {
    class: "display",
    scripts: ["Latin"],
    latinKb: 3,
    suits: "retro games, demo scenes and start screens",
    goesWith: [
      {
        font: "font-vt323",
        for: "text",
      },
      {
        font: "font-space-mono",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2021 The Sixtyfour Project Authors (https://github.com/jenskutilek/homecomputer-fonts)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/sixtyfour/OFL.txt",
  },
} as const satisfies Item;

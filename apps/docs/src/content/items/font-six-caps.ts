import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-six-caps",
  title: "Six Caps",
  description: "Extremely narrow capitals, many times taller than wide, for a few words.",
  category: "typography",
  keywords: ["ultra condensed", "capitals", "film credits", "poster"],
  notes: [oneWeight],
  font: {
    family: "Six Caps",
    import: "Six_Caps",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/six-caps",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Six+Caps",
  },
  about: {
    class: "display",
    scripts: ["Latin"],
    latinKb: 14,
    suits: "film credits and tall poster lines",
    goesWith: [
      {
        font: "font-oswald",
        for: "second lines",
      },
      {
        font: "font-work-sans",
        for: "text",
      },
    ],
    copyright:
      'Copyright (c) 2011, Vernon Adams (vern@newtypography.co.uk), with Reserved Font Name "Six Caps" "SixCaps".',
    licenceText: "https://github.com/google/fonts/blob/main/ofl/sixcaps/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;

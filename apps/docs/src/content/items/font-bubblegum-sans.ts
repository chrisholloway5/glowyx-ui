import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-bubblegum-sans",
  title: "Bubblegum Sans",
  description: "Bouncing brush letters with a 1930s swing, for bright short words.",
  category: "typography",
  keywords: ["brush", "kids", "bouncy", "birthday", "one weight"],
  notes: [oneWeight],
  font: {
    family: "Bubblegum Sans",
    import: "Bubblegum_Sans",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/bubblegum-sans",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Bubblegum+Sans",
  },
  about: {
    class: "display",
    scripts: ["Latin"],
    latinKb: 14,
    suits: "birthdays, children's books and snacks",
    goesWith: [
      {
        font: "font-nunito",
        for: "text",
      },
      {
        font: "font-abeezee",
        for: "text",
      },
    ],
    copyright:
      'Copyright (c) 2011 Angel Koziupa (sudtipos@sudtipos.com), Copyright (c) 2011 Alejandro Paul (sudtipos@sudtipos.com), with Reserved Font Name "Bubblegum Sans"',
    licenceText: "https://github.com/google/fonts/blob/main/ofl/bubblegumsans/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;

import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-monoton",
  title: "Monoton",
  description: "Three parallel lines for each stroke, like metal type of the 1930s.",
  category: "typography",
  keywords: ["parallel lines", "disco", "retro", "neon", "one weight"],
  notes: [oneWeight],
  font: {
    family: "Monoton",
    import: "Monoton",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/monoton",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Monoton",
  },
  about: {
    class: "display",
    scripts: ["Latin"],
    latinKb: 16,
    suits: "discos, cinemas and one large word",
    goesWith: [
      {
        font: "font-poppins",
        for: "text",
      },
      {
        font: "font-josefin-sans",
        for: "text",
      },
    ],
    copyright:
      'Copyright (c) 2011 by vernon adams (vern@newtypography.co.uk), with Reserved Font Names "Monoton"',
    licenceText: "https://github.com/google/fonts/blob/main/ofl/monoton/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;

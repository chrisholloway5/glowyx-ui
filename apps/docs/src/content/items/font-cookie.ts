import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-cookie",
  title: "Cookie",
  description: "A sweet, round brush script with the look of 1950s advertising.",
  category: "typography",
  keywords: ["1950s", "brush", "pin-up", "bakery", "one weight"],
  notes: [oneWeight],
  font: {
    family: "Cookie",
    import: "Cookie",
    variable: "--font-heading",
    fallback: "cursive",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/cookie",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Cookie",
  },
  about: {
    class: "handwriting",
    scripts: ["Latin"],
    latinKb: 14,
    suits: "cake shops, retro adverts and menus",
    goesWith: [
      {
        font: "font-josefin-sans",
        for: "text",
      },
      {
        font: "font-quattrocento-sans",
        for: "text",
      },
    ],
    copyright:
      'Copyright (c) 2011 by Ania Kruk (hello@aniakruk.com), with Reserved Font Name "Cookie".',
    licenceText: "https://github.com/google/fonts/blob/main/ofl/cookie/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;

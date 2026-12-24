import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-dm-serif-display",
  title: "DM Serif Display",
  description: "A confident, high-contrast serif in one weight, for headlines and menus.",
  category: "typography",
  keywords: ["headline", "didone", "menu", "poster"],
  notes: [oneWeight],
  font: {
    family: "DM Serif Display",
    import: "DM_Serif_Display",
    variable: "--font-heading",
    fallback: "ui-serif, Georgia, serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/dm-serif-display",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/DM+Serif+Display",
  },
  about: {
    class: "serif",
    scripts: ["Latin"],
    italic: true,
    latinKb: 24,
    suits: "headlines, posters and menus",
    goesWith: [
      {
        font: "font-dm-sans",
        for: "body text",
      },
    ],
    copyright:
      "Copyright 2014-2018 Adobe (http://www.adobe.com/), with Reserved Font Name 'Source'. All Rights Reserved. Source is a trademark of Adobe in the United States and/or other countries. Copyright 2019 Google LLC.",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/dmserifdisplay/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;

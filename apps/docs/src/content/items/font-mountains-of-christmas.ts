import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-mountains-of-christmas",
  title: "Mountains of Christmas",
  description: "Curly, hand-drawn serifs with a wobble, for the weeks before Christmas.",
  category: "typography",
  keywords: ["christmas", "winter", "curly", "holiday"],
  font: {
    family: "Mountains of Christmas",
    import: "Mountains_of_Christmas",
    variable: "--font-heading",
    fallback: "ui-serif, Georgia, serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/mountains-of-christmas",
    weights: ["400", "700"],
    subsets: ["latin"],
    licence: "Apache-2.0",
    source: "https://fonts.google.com/specimen/Mountains+of+Christmas",
  },
  about: {
    class: "display",
    scripts: ["Latin"],
    latinKb: 56,
    suits: "Christmas markets, cards and gift tags",
    goesWith: [
      {
        font: "font-lora",
        for: "text",
      },
      {
        font: "font-quattrocento",
        for: "text",
      },
    ],
    copyright:
      'Copyright (c) 2010 2011, Font Diner, Inc DBA Tart Workshop (diner@fontdiner.com) with Reserved Font Name "Mountains of Christmas"',
    licenceText:
      "https://github.com/google/fonts/blob/main/apache/mountainsofchristmas/LICENSE.txt",
    reservedName: true,
  },
} as const satisfies Item;

import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-oleo-script",
  title: "Oleo Script",
  description: "A bold unconnected script that stays readable on a package.",
  category: "typography",
  keywords: ["packaging", "bold script", "food", "vintage"],
  font: {
    family: "Oleo Script",
    import: "Oleo_Script",
    variable: "--font-heading",
    fallback: "cursive",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/oleo-script",
    weights: ["400", "700"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Oleo+Script",
  },
  about: {
    class: "handwriting",
    scripts: ["Latin"],
    latinKb: 12,
    suits: "packages, menus and cafe signs",
    goesWith: [
      {
        font: "font-open-sans",
        for: "text",
      },
      {
        font: "font-bitter",
        for: "text",
      },
    ],
    copyright:
      'Copyright (c) 2012, Soytutype (contact@soytutype.com.ar|soytutype@gmail.com), with Reserved Font Name "Oleo Script"',
    licenceText: "https://github.com/google/fonts/blob/main/ofl/oleoscript/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;

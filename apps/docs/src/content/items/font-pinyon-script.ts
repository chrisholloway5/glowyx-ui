import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-pinyon-script",
  title: "Pinyon Script",
  description: "A formal English roundhand with showy swashes, for one elegant line.",
  category: "typography",
  keywords: ["roundhand", "copperplate", "wedding", "formal", "one weight"],
  notes: [oneWeight],
  font: {
    family: "Pinyon Script",
    import: "Pinyon_Script",
    variable: "--font-heading",
    fallback: "cursive",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/pinyon-script",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Pinyon+Script",
  },
  about: {
    class: "handwriting",
    scripts: ["Latin", "Vietnamese"],
    latinKb: 39,
    suits: "weddings, diplomas and hotel menus",
    goesWith: [
      {
        font: "font-cormorant-garamond",
        for: "text",
      },
      {
        font: "font-eb-garamond",
        for: "text",
      },
    ],
    copyright: "Copyright 2024 The Pinyon Project Authors (https://github.com/SorkinType/Pinyon)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/pinyonscript/OFL.txt",
  },
} as const satisfies Item;

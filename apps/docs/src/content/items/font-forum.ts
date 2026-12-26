import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-forum",
  title: "Forum",
  description: "Roman capitals and light small letters, in the proportions of inscriptions.",
  category: "typography",
  keywords: ["roman", "antique", "cyrillic", "museum", "one weight"],
  notes: [oneWeight],
  font: {
    family: "Forum",
    import: "Forum",
    variable: "--font-heading",
    fallback: "ui-serif, Georgia, serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/forum",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Forum",
  },
  about: {
    class: "serif",
    scripts: ["Latin", "Cyrillic"],
    latinKb: 24,
    suits: "museums, wine and titles in Cyrillic",
    goesWith: [
      {
        font: "font-eb-garamond",
        for: "text",
      },
      {
        font: "font-montserrat",
        for: "text",
      },
    ],
    copyright:
      'Copyright (c) 2011, Denis Masharov <denis.masharov@gmail.com>, with Reserved Font Name "Forum".',
    licenceText: "https://github.com/google/fonts/blob/main/ofl/forum/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;

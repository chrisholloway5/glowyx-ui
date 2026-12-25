import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-charm",
  title: "Charm",
  description: "Thai written with a flat pen, swinging above and below the line.",
  category: "typography",
  keywords: ["thai font", "calligraphy", "temple", "flat pen"],
  font: {
    family: "Charm",
    import: "Charm",
    variable: "--font-thai",
    fallback: "cursive",
    selector: '[lang|="th"], [lang|="th"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/charm",
    weights: ["400", "700"],
    subsets: ["thai", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Charm",
  },
  about: {
    class: "handwriting",
    scripts: ["Thai", "Latin", "Vietnamese"],
    languages: ["th"],
    latinKb: 19,
    suits: "temples, invitations and poems in Thai",
    goesWith: [
      {
        font: "font-taviraj",
        for: "text",
      },
      {
        font: "font-sarabun",
        for: "long Thai texts",
      },
    ],
    copyright: "Copyright 2018 The Charm Project Authors (https://github.com/cadsondemak/charm)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/charm/OFL.txt",
  },
} as const satisfies Item;

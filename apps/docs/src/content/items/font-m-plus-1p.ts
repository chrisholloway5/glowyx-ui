import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-m-plus-1p",
  title: "M PLUS 1p",
  description: "A plain, modern Japanese gothic with an open Latin, in several weights.",
  category: "typography",
  keywords: ["japanese font", "gothic", "app", "modern"],
  font: {
    family: "M PLUS 1p",
    import: "M_PLUS_1p",
    variable: "--font-japanese",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="ja"], [lang|="ja"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/m-plus-1p",
    weights: ["400", "500", "700"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/M+PLUS+1p",
  },
  about: {
    class: "sans",
    scripts: ["Japanese", "Cyrillic", "Greek", "Hebrew", "Latin", "Vietnamese"],
    languages: ["ja"],
    latinKb: 17,
    sliced: true,
    suits: "apps, blogs and presentations in Japanese",
    goesWith: [
      {
        font: "font-m-plus-1-code",
        for: "code",
      },
      {
        font: "font-shippori-mincho",
        for: "reading",
      },
    ],
    copyright: "Copyright 2016 The M+ Project Authors.",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/mplus1p/OFL.txt",
  },
} as const satisfies Item;

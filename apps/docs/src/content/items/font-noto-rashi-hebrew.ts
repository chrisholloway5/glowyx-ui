import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-noto-rashi-hebrew",
  title: "Noto Rashi Hebrew",
  description: "The half-cursive Hebrew in which commentaries are printed round a text.",
  category: "typography",
  keywords: ["hebrew font", "rashi", "talmud", "commentary", "rtl"],
  font: {
    family: "Noto Rashi Hebrew",
    import: "Noto_Rashi_Hebrew",
    variable: "--font-hebrew",
    fallback: "ui-serif, Georgia, serif",
    selector: '[lang|="he"], [lang|="he"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/noto-rashi-hebrew",
    subsets: ["hebrew", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Noto+Rashi+Hebrew",
  },
  about: {
    class: "serif",
    scripts: ["Hebrew", "Latin"],
    languages: ["he"],
    axes: [
      {
        tag: "wght",
        min: 100,
        max: 900,
        default: 400,
      },
    ],
    latinKb: 28,
    suits: "commentaries beside a Hebrew text",
    goesWith: [
      {
        font: "font-noto-serif-hebrew",
        for: "the main text",
      },
      {
        font: "font-david-libre",
        for: "the main text",
      },
    ],
    copyright: "Copyright 2022 The Noto Project Authors (https://github.com/notofonts/hebrew)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/notorashihebrew/OFL.txt",
  },
} as const satisfies Item;

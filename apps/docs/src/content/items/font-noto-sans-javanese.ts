import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-noto-sans-javanese",
  title: "Noto Sans Javanese",
  description: "A plain cut of the Javanese script, whose letters stack above and below.",
  category: "typography",
  keywords: ["javanese font", "hanacaraka", "indonesia", "noto"],
  font: {
    family: "Noto Sans Javanese",
    import: "Noto_Sans_Javanese",
    variable: "--font-javanese",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="jv-Java"], [lang|="jv-Java"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/noto-sans-javanese",
    subsets: ["javanese", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Noto+Sans+Javanese",
  },
  about: {
    class: "sans",
    scripts: ["Javanese", "Latin"],
    languages: ["jv-Java"],
    axes: [
      {
        tag: "wght",
        min: 400,
        max: 700,
        default: 400,
      },
    ],
    latinKb: 17,
    suits: "signs, lessons and culture in Javanese",
    goesWith: [
      {
        font: "font-noto-sans",
        for: "Latin letters",
      },
      {
        font: "font-plus-jakarta-sans",
        for: "Latin letters",
      },
    ],
    copyright: "Copyright 2022 The Noto Project Authors (https://github.com/notofonts/javanese)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/notosansjavanese/OFL.txt",
  },
} as const satisfies Item;

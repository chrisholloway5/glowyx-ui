import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-noto-nastaliq-urdu",
  title: "Noto Nastaliq Urdu",
  description: "Urdu in its hanging, sloping nastaliq hand; give its lines plenty of height.",
  category: "typography",
  keywords: ["urdu font", "nastaliq", "pakistan", "rtl"],
  notes: [
    {
      id: "line-height",
      title: "Line height",
      text: "Nastaliq slopes down through each word and needs about twice its size for a line. With less, lines touch and boxes cut letters off.",
      code: '[lang|="ur"] {\n  line-height: 2.2;\n}',
      lang: "css",
    },
  ],
  font: {
    family: "Noto Nastaliq Urdu",
    import: "Noto_Nastaliq_Urdu",
    variable: "--font-urdu",
    fallback: "ui-serif, Georgia, serif",
    selector: '[lang|="ur"], [lang|="ur"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/noto-nastaliq-urdu",
    subsets: ["arabic", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Noto+Nastaliq+Urdu",
  },
  about: {
    class: "serif",
    scripts: ["Arabic", "Latin"],
    languages: ["ur"],
    axes: [
      {
        tag: "wght",
        min: 400,
        max: 700,
        default: 400,
      },
    ],
    latinKb: 20,
    suits: "Urdu news, poems and names",
    goesWith: [
      {
        font: "font-noto-sans",
        for: "Latin letters",
      },
    ],
    copyright: "Copyright 2022 The Noto Project Authors (https://github.com/notofonts/nastaliq)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/notonastaliqurdu/OFL.txt",
  },
} as const satisfies Item;

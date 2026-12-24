import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-noto-sans-armenian",
  title: "Noto Sans Armenian",
  description: "A sans for Armenian, large and small letters, in nine weights.",
  category: "typography",
  keywords: ["armenian font", "armenia", "hayeren"],
  font: {
    family: "Noto Sans Armenian",
    import: "Noto_Sans_Armenian",
    variable: "--font-armenian",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="hy"], [lang|="hy"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/noto-sans-armenian",
    subsets: ["armenian", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Noto+Sans+Armenian",
  },
  about: {
    class: "sans",
    scripts: ["Armenian", "Latin"],
    languages: ["hy"],
    axes: [
      {
        tag: "wdth",
        min: 62.5,
        max: 100,
        default: 100,
      },
      {
        tag: "wght",
        min: 100,
        max: 900,
        default: 400,
      },
    ],
    axesCss: "wdth.css",
    latinKb: 31,
    suits: "interfaces in Armenian",
    goesWith: [
      {
        font: "font-noto-sans",
        for: "Latin letters",
      },
    ],
    copyright: "Copyright 2022 The Noto Project Authors (https://github.com/notofonts/armenian)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/notosansarmenian/OFL.txt",
  },
} as const satisfies Item;

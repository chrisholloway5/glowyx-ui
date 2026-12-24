import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-noto-sans-lao",
  title: "Noto Sans Lao",
  description: "A sans for Lao interfaces that matches the Noto one for Thai.",
  category: "typography",
  keywords: ["lao font", "laos", "laotian"],
  font: {
    family: "Noto Sans Lao",
    import: "Noto_Sans_Lao",
    variable: "--font-lao",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="lo"], [lang|="lo"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/noto-sans-lao",
    subsets: ["lao", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Noto+Sans+Lao",
  },
  about: {
    class: "sans",
    scripts: ["Lao", "Latin"],
    languages: ["lo"],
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
    latinKb: 25,
    suits: "interfaces in Lao",
    goesWith: [
      {
        font: "font-noto-sans",
        for: "Latin letters",
      },
    ],
    copyright: "Copyright 2022 The Noto Project Authors (https://github.com/notofonts/lao)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/notosanslao/OFL.txt",
  },
} as const satisfies Item;

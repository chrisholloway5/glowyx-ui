import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-noto-sans-tamil",
  title: "Noto Sans Tamil",
  description: "An even sans for Tamil, for apps in India, Sri Lanka and Singapore.",
  category: "typography",
  keywords: ["tamil font", "indic", "india"],
  font: {
    family: "Noto Sans Tamil",
    import: "Noto_Sans_Tamil",
    variable: "--font-tamil",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="ta"], [lang|="ta"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/noto-sans-tamil",
    subsets: ["tamil", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Noto+Sans+Tamil",
  },
  about: {
    class: "sans",
    scripts: ["Tamil", "Latin"],
    languages: ["ta"],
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
    latinKb: 32,
    suits: "interfaces in Tamil",
    goesWith: [
      {
        font: "font-noto-sans",
        for: "Latin letters",
      },
    ],
    copyright: "Copyright 2022 The Noto Project Authors (https://github.com/notofonts/tamil)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/notosanstamil/OFL.txt",
  },
} as const satisfies Item;

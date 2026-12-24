import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-noto-sans-bengali",
  title: "Noto Sans Bengali",
  description: "A sans that serves both Bengali and Assamese, for apps and forms.",
  category: "typography",
  keywords: ["bengali font", "bangla", "assamese", "indic"],
  font: {
    family: "Noto Sans Bengali",
    import: "Noto_Sans_Bengali",
    variable: "--font-bengali",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector:
      '[lang|="bn"], [lang|="as"], [lang|="bn"] :is(h1, h2, h3, h4, h5, h6), [lang|="as"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/noto-sans-bengali",
    subsets: ["bengali", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Noto+Sans+Bengali",
  },
  about: {
    class: "sans",
    scripts: ["Bengali", "Latin"],
    languages: ["bn", "as"],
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
    suits: "interfaces in Bengali",
    goesWith: [
      {
        font: "font-noto-sans",
        for: "Latin letters",
      },
    ],
    copyright: "Copyright 2022 The Noto Project Authors (https://github.com/notofonts/bengali)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/notosansbengali/OFL.txt",
  },
} as const satisfies Item;

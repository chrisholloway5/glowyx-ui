import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-noto-serif-bengali",
  title: "Noto Serif Bengali",
  description: "A Bengali text serif from thin to black, normal or condensed.",
  category: "typography",
  keywords: ["bengali font", "bangla", "assamese", "noto", "book"],
  font: {
    family: "Noto Serif Bengali",
    import: "Noto_Serif_Bengali",
    variable: "--font-bengali",
    fallback: "ui-serif, Georgia, serif",
    selector:
      '[lang|="bn"], [lang|="as"], [lang|="bn"] :is(h1, h2, h3, h4, h5, h6), [lang|="as"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/noto-serif-bengali",
    subsets: ["bengali", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Noto+Serif+Bengali",
  },
  about: {
    class: "serif",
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
    latinKb: 28,
    suits: "articles and books in Bengali",
    goesWith: [
      {
        font: "font-noto-serif",
        for: "Latin letters",
      },
      {
        font: "font-noto-sans-bengali",
        for: "the interface",
      },
    ],
    copyright: "Copyright 2022 The Noto Project Authors (https://github.com/notofonts/bengali)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/notoserifbengali/OFL.txt",
  },
} as const satisfies Item;

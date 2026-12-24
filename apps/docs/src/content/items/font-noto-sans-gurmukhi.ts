import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-noto-sans-gurmukhi",
  title: "Noto Sans Gurmukhi",
  description: "A sans for Punjabi as India writes it, in Gurmukhi letters.",
  category: "typography",
  keywords: ["punjabi font", "gurmukhi", "indic"],
  font: {
    family: "Noto Sans Gurmukhi",
    import: "Noto_Sans_Gurmukhi",
    variable: "--font-gurmukhi",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="pa"], [lang|="pa"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/noto-sans-gurmukhi",
    subsets: ["gurmukhi", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Noto+Sans+Gurmukhi",
  },
  about: {
    class: "sans",
    scripts: ["Gurmukhi", "Latin"],
    languages: ["pa"],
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
    suits: "interfaces in Punjabi",
    goesWith: [
      {
        font: "font-noto-sans",
        for: "Latin letters",
      },
    ],
    copyright: "Copyright 2022 The Noto Project Authors (https://github.com/notofonts/gurmukhi)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/notosansgurmukhi/OFL.txt",
  },
} as const satisfies Item;

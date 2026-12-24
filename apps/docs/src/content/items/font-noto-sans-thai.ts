import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-noto-sans-thai",
  title: "Noto Sans Thai",
  description: "A Thai sans without loops, for menus, buttons and forms.",
  category: "typography",
  keywords: ["thai font", "loopless", "thailand"],
  font: {
    family: "Noto Sans Thai",
    import: "Noto_Sans_Thai",
    variable: "--font-thai",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="th"], [lang|="th"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/noto-sans-thai",
    subsets: ["thai", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Noto+Sans+Thai",
  },
  about: {
    class: "sans",
    scripts: ["Thai", "Latin"],
    languages: ["th"],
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
    suits: "interfaces in Thai",
    goesWith: [
      {
        font: "font-noto-sans",
        for: "Latin letters",
      },
    ],
    copyright: "Copyright 2022 The Noto Project Authors (https://github.com/notofonts/thai)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/notosansthai/OFL.txt",
  },
} as const satisfies Item;

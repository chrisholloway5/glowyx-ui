import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-noto-sans-meetei-mayek",
  title: "Noto Sans Meetei Mayek",
  description: "A sans for the script of Manipuri, revived in India's schools.",
  category: "typography",
  keywords: ["manipuri font", "meitei", "manipur", "noto"],
  font: {
    family: "Noto Sans Meetei Mayek",
    import: "Noto_Sans_Meetei_Mayek",
    variable: "--font-meetei-mayek",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="mni-Mtei"], [lang|="mni-Mtei"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/noto-sans-meetei-mayek",
    subsets: ["meetei-mayek", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Noto+Sans+Meetei+Mayek",
  },
  about: {
    class: "sans",
    scripts: ["Meetei Mayek", "Latin"],
    languages: ["mni-Mtei"],
    axes: [
      {
        tag: "wght",
        min: 100,
        max: 900,
        default: 400,
      },
    ],
    latinKb: 24,
    suits: "texts and lessons in Manipuri",
    goesWith: [
      {
        font: "font-noto-sans",
        for: "Latin letters",
      },
      {
        font: "font-noto-sans-bengali",
        for: "Manipuri in Bengali letters",
      },
    ],
    copyright:
      "Copyright 2022 The Noto Project Authors (https://github.com/notofonts/meetei-mayek)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/notosansmeeteimayek/OFL.txt",
  },
} as const satisfies Item;

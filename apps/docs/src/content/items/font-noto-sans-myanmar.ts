import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-noto-sans-myanmar",
  title: "Noto Sans Myanmar",
  description: "A Unicode sans for Burmese, for apps and sites in Myanmar.",
  category: "typography",
  keywords: ["burmese font", "myanmar", "burma"],
  font: {
    family: "Noto Sans Myanmar",
    import: "Noto_Sans_Myanmar",
    variable: "--font-myanmar",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="my"], [lang|="my"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/noto-sans-myanmar",
    subsets: ["myanmar", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Noto+Sans+Myanmar",
  },
  about: {
    class: "sans",
    scripts: ["Myanmar", "Latin"],
    languages: ["my"],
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
    suits: "interfaces in Burmese",
    goesWith: [
      {
        font: "font-noto-sans",
        for: "Latin letters",
      },
    ],
    copyright: "Copyright 2022 The Noto Project Authors (https://github.com/notofonts/myanmar)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/notosansmyanmar/OFL.txt",
  },
} as const satisfies Item;

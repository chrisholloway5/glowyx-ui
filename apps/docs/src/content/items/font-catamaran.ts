import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-catamaran",
  title: "Catamaran",
  description: "A Tamil sans of even line with nine weights, for text and headings.",
  category: "typography",
  keywords: ["tamil font", "monoline", "headline", "app"],
  font: {
    family: "Catamaran",
    import: "Catamaran",
    variable: "--font-tamil",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="ta"], [lang|="ta"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/catamaran",
    subsets: ["tamil", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Catamaran",
  },
  about: {
    class: "sans",
    scripts: ["Tamil", "Latin"],
    languages: ["ta"],
    axes: [
      {
        tag: "wght",
        min: 100,
        max: 900,
        default: 400,
      },
    ],
    latinKb: 33,
    suits: "sites and headlines in Tamil",
    goesWith: [
      {
        font: "font-noto-serif-tamil",
        for: "reading",
      },
      {
        font: "font-hind-madurai",
        for: "forms",
      },
    ],
    copyright: "Copyright 2014 The Catamaran Authors (pria.ravichandran@gmail.com)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/catamaran/OFL.txt",
  },
} as const satisfies Item;

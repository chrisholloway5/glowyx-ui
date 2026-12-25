import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-baloo-bhaina-2",
  title: "Baloo Bhaina 2",
  description: "The Odia Baloo: round, soft and best in large sizes.",
  category: "typography",
  keywords: ["odia font", "oriya", "round", "kids", "friendly"],
  font: {
    family: "Baloo Bhaina 2",
    import: "Baloo_Bhaina_2",
    variable: "--font-oriya",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="or"], [lang|="or"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/baloo-bhaina-2",
    subsets: ["oriya", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Baloo+Bhaina+2",
  },
  about: {
    class: "display",
    scripts: ["Odia", "Latin", "Vietnamese"],
    languages: ["or"],
    axes: [
      {
        tag: "wght",
        min: 400,
        max: 800,
        default: 400,
      },
    ],
    latinKb: 33,
    suits: "children, snacks and games in Odia",
    goesWith: [
      {
        font: "font-noto-sans-oriya",
        for: "text",
      },
      {
        font: "font-noto-serif-oriya",
        for: "reading",
      },
    ],
    copyright: "Copyright 2019 The Baloo 2 Project Authors (https://github.com/EkType/Baloo2)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/baloobhaina2/OFL.txt",
  },
} as const satisfies Item;

import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-baloo-tamma-2",
  title: "Baloo Tamma 2",
  description: "The Kannada Baloo: round, soft and best in large sizes.",
  category: "typography",
  keywords: ["kannada font", "round", "kids", "friendly"],
  font: {
    family: "Baloo Tamma 2",
    import: "Baloo_Tamma_2",
    variable: "--font-kannada",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="kn"], [lang|="kn"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/baloo-tamma-2",
    subsets: ["kannada", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Baloo+Tamma+2",
  },
  about: {
    class: "display",
    scripts: ["Kannada", "Latin", "Vietnamese"],
    languages: ["kn"],
    axes: [
      {
        tag: "wght",
        min: 400,
        max: 800,
        default: 400,
      },
    ],
    latinKb: 32,
    suits: "children, snacks and games in Kannada",
    goesWith: [
      {
        font: "font-hind-mysuru",
        for: "text",
      },
      {
        font: "font-noto-sans-kannada",
        for: "text",
      },
    ],
    copyright: "Copyright 2019 The Baloo 2 Project Authors (https://github.com/EkType/Baloo2)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/balootamma2/OFL.txt",
  },
} as const satisfies Item;

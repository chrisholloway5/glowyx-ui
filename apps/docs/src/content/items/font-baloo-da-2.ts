import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-baloo-da-2",
  title: "Baloo Da 2",
  description: "The Bengali Baloo: round, soft and best in large sizes.",
  category: "typography",
  keywords: ["bengali font", "bangla", "round", "kids", "friendly"],
  font: {
    family: "Baloo Da 2",
    import: "Baloo_Da_2",
    variable: "--font-bengali",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector:
      '[lang|="bn"], [lang|="as"], [lang|="bn"] :is(h1, h2, h3, h4, h5, h6), [lang|="as"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/baloo-da-2",
    subsets: ["bengali", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Baloo+Da+2",
  },
  about: {
    class: "display",
    scripts: ["Bengali", "Latin", "Vietnamese"],
    languages: ["bn", "as"],
    axes: [
      {
        tag: "wght",
        min: 400,
        max: 800,
        default: 400,
      },
    ],
    latinKb: 31,
    suits: "children, snacks and games in Bengali",
    goesWith: [
      {
        font: "font-hind-siliguri",
        for: "text",
      },
      {
        font: "font-noto-sans-bengali",
        for: "text",
      },
    ],
    copyright: "Copyright 2019 The Baloo 2 Project Authors (https://github.com/EkType/Baloo2)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/balooda2/OFL.txt",
  },
} as const satisfies Item;

import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-atma",
  title: "Atma",
  description: "An informal Bengali with the bounce of a comic, in several weights.",
  category: "typography",
  keywords: ["bengali font", "bangla", "comic", "informal", "kids"],
  font: {
    family: "Atma",
    import: "Atma",
    variable: "--font-bengali",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector:
      '[lang|="bn"], [lang|="as"], [lang|="bn"] :is(h1, h2, h3, h4, h5, h6), [lang|="as"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/atma",
    weights: ["400", "500", "600", "700"],
    subsets: ["bengali", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Atma",
  },
  about: {
    class: "display",
    scripts: ["Bengali", "Latin"],
    languages: ["bn", "as"],
    latinKb: 22,
    suits: "comics, children's pages and invitations in Bengali",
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
    copyright: "Copyright 2010 The Atma Project Authors (https://github.com/BlackFoundryCom/Atma)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/atma/OFL.txt",
  },
} as const satisfies Item;

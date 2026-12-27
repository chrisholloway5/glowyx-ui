import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-mitr",
  title: "Mitr",
  description: "A broad, rounded Thai whose name means friend, dark even in regular.",
  category: "typography",
  keywords: ["thai font", "rounded", "friendly", "bold"],
  font: {
    family: "Mitr",
    import: "Mitr",
    variable: "--font-thai",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="th"], [lang|="th"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/mitr",
    weights: ["400", "500", "600", "700"],
    subsets: ["thai", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Mitr",
  },
  about: {
    class: "sans",
    scripts: ["Thai", "Latin", "Vietnamese"],
    languages: ["th"],
    latinKb: 22,
    suits: "food, families and friendly brands in Thai",
    goesWith: [
      {
        font: "font-sarabun",
        for: "long Thai texts",
      },
      {
        font: "font-k2d",
        for: "text",
      },
    ],
    copyright: "Copyright 2015 The Mitr Project Authors (https://github.com/cadsondemak/mitr)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/mitr/OFL.txt",
  },
} as const satisfies Item;

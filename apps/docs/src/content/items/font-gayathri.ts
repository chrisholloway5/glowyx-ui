import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-gayathri",
  title: "Gayathri",
  description: "A gentle Malayalam display sans, wide and thin-lined.",
  category: "typography",
  keywords: ["malayalam font", "kerala", "headline", "poster"],
  font: {
    family: "Gayathri",
    import: "Gayathri",
    variable: "--font-malayalam",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="ml"], [lang|="ml"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/gayathri",
    weights: ["400", "700"],
    subsets: ["malayalam", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Gayathri",
  },
  about: {
    class: "sans",
    scripts: ["Malayalam", "Latin"],
    languages: ["ml"],
    latinKb: 9,
    suits: "headlines and captions in Malayalam",
    goesWith: [
      {
        font: "font-manjari",
        for: "text",
      },
      {
        font: "font-noto-sans-malayalam",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2019 The Gayathri Project Authors (https://gitlab.com/smc/fonts/gayathri)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/gayathri/OFL.txt",
  },
} as const satisfies Item;

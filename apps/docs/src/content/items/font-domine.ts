import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-domine",
  title: "Domine",
  description: "A square-shouldered text serif, tuned for body text on ordinary screens.",
  category: "typography",
  keywords: ["news", "blog", "body text", "square"],
  font: {
    family: "Domine",
    import: "Domine",
    variable: "--font-serif",
    fallback: "ui-serif, Georgia, serif",
    dependency: "@fontsource-variable/domine",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Domine",
  },
  about: {
    class: "serif",
    scripts: ["Latin"],
    axes: [
      {
        tag: "wght",
        min: 400,
        max: 700,
        default: 400,
      },
    ],
    latinKb: 27,
    suits: "blogs, news and magazines",
    goesWith: [
      {
        font: "font-oswald",
        for: "headings",
      },
      {
        font: "font-open-sans",
        for: "captions",
      },
    ],
    copyright:
      "Copyright 2020 The Domine Project Authors (https://github.com/googlefonts/domine) Copyright (c) 2012, Pablo Impallari (www.impallari.com|impallari@gmail.com), Copyright (c) 2012, Pablo Impallari (www.impallari.com|impallari@gmail.com), Copyright (c) 2012, Rodrigo Fuenzalida (www.rfuenzalida.com|hello@rfuenzalida.com), Copyright (c) 2012, Brenda Gallo (gbrenda1987@gmail.com), with Reserved Font Name Domine.",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/domine/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;

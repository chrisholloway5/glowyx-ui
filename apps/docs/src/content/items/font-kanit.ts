import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-kanit",
  title: "Kanit",
  description: "A square, modern Thai face without loops, for shops, sport and brands.",
  category: "typography",
  keywords: ["thai font", "loopless", "headings", "sport"],
  font: {
    family: "Kanit",
    import: "Kanit",
    variable: "--font-thai",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="th"], [lang|="th"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/kanit",
    weights: ["400", "500", "600", "700"],
    subsets: ["thai", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Kanit",
  },
  about: {
    class: "sans",
    scripts: ["Thai", "Latin", "Vietnamese"],
    languages: ["th"],
    italic: true,
    latinKb: 19,
    suits: "Thai headings, shops, sport and technology",
    goesWith: [
      {
        font: "font-sarabun",
        for: "long Thai texts",
      },
    ],
    copyright: "Copyright 2020 The Kanit Project Authors (https://github.com/cadsondemak/kanit)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/kanit/OFL.txt",
  },
} as const satisfies Item;

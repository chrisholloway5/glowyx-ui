import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-bai-jamjuree",
  title: "Bai Jamjuree",
  description: "A square-shouldered Thai sans near Eurostile, for headings and short texts.",
  category: "typography",
  keywords: ["thai font", "square", "technical", "eurostile"],
  font: {
    family: "Bai Jamjuree",
    import: "Bai_Jamjuree",
    variable: "--font-thai",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="th"], [lang|="th"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/bai-jamjuree",
    weights: ["400", "500", "600", "700"],
    subsets: ["thai", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Bai+Jamjuree",
  },
  about: {
    class: "sans",
    scripts: ["Thai", "Latin", "Vietnamese"],
    languages: ["th"],
    italic: true,
    latinKb: 11,
    suits: "technology, cars and headings in Thai",
    goesWith: [
      {
        font: "font-sarabun",
        for: "long Thai texts",
      },
      {
        font: "font-chakra-petch",
        for: "labels",
      },
    ],
    copyright: "Copyright 2018 Bai Jamjuree (https://github.com/cadsondemak/Bai-Jamjuree)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/baijamjuree/OFL.txt",
  },
} as const satisfies Item;

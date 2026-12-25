import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-chakra-petch",
  title: "Chakra Petch",
  description: "A square Thai sans with cut corners that keeps the loops of its letters.",
  category: "typography",
  keywords: ["thai font", "looped", "square", "game", "technology"],
  font: {
    family: "Chakra Petch",
    import: "Chakra_Petch",
    variable: "--font-thai",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="th"], [lang|="th"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/chakra-petch",
    weights: ["400", "500", "600", "700"],
    subsets: ["thai", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Chakra+Petch",
  },
  about: {
    class: "sans",
    scripts: ["Thai", "Latin", "Vietnamese"],
    languages: ["th"],
    italic: true,
    latinKb: 9,
    suits: "games, machines and technical pages in Thai",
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
    copyright:
      "Copyright 2018 The Chakra Petch Project Authors (https://github.com/m4rc1e/Chakra-Petch.git)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/chakrapetch/OFL.txt",
  },
} as const satisfies Item;

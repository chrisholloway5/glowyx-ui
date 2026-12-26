import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-merienda",
  title: "Merienda",
  description: "A soft, slightly narrow brush script in seven weights.",
  category: "typography",
  keywords: ["brush", "snack", "soft", "invitation", "vietnamese"],
  font: {
    family: "Merienda",
    import: "Merienda",
    variable: "--font-heading",
    fallback: "cursive",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource-variable/merienda",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Merienda",
  },
  about: {
    class: "handwriting",
    scripts: ["Latin", "Vietnamese"],
    axes: [
      {
        tag: "wght",
        min: 300,
        max: 900,
        default: 400,
      },
    ],
    latinKb: 51,
    suits: "cafes, children's parties and short stories",
    goesWith: [
      {
        font: "font-nunito",
        for: "text",
      },
      {
        font: "font-lora",
        for: "text",
      },
    ],
    copyright:
      'Copyright 2017 The Merienda Project Authors (https://github.com/etunni/merienda) with Reserved Font Name "Merienda"',
    licenceText: "https://github.com/google/fonts/blob/main/ofl/merienda/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;

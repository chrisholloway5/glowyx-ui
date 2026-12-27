import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-kaushan-script",
  title: "Kaushan Script",
  description: "An energetic brush script with rough edges left as they were.",
  category: "typography",
  keywords: ["brush", "energetic", "rough", "sport", "one weight"],
  notes: [oneWeight],
  font: {
    family: "Kaushan Script",
    import: "Kaushan_Script",
    variable: "--font-heading",
    fallback: "cursive",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/kaushan-script",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Kaushan+Script",
  },
  about: {
    class: "handwriting",
    scripts: ["Latin"],
    latinKb: 34,
    suits: "street food, travel and strong short words",
    goesWith: [
      {
        font: "font-open-sans",
        for: "text",
      },
      {
        font: "font-work-sans",
        for: "text",
      },
    ],
    copyright:
      "Copyright (c) 2011, Pablo Impallari (www.impallari.com|impallari@gmail.com), Copyright (c) 2011, Igino Marini. (www.ikern.com|mail@iginomarini.com), with Reserved Font Name Kaushan Script.",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/kaushanscript/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;

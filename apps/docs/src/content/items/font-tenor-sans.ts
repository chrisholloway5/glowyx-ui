import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-tenor-sans",
  title: "Tenor Sans",
  description: "A thin humanist sans with slightly flared strokes, for quiet elegant titles.",
  category: "typography",
  keywords: ["elegant", "flared", "fashion", "cosmetics", "one weight"],
  notes: [oneWeight],
  font: {
    family: "Tenor Sans",
    import: "Tenor_Sans",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/tenor-sans",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Tenor+Sans",
  },
  about: {
    class: "sans",
    scripts: ["Latin", "Cyrillic"],
    latinKb: 18,
    suits: "cosmetics, fashion and light titles",
    goesWith: [
      {
        font: "font-lato",
        for: "text",
      },
      {
        font: "font-raleway",
        for: "text",
      },
    ],
    copyright:
      'Copyright (c) 2011, Denis Masharov <denis.masharov@gmail.com>, with Reserved Font Name "Tenor", "Tenor Sans".',
    licenceText: "https://github.com/google/fonts/blob/main/ofl/tenorsans/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;

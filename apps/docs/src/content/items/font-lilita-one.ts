import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-lilita-one",
  title: "Lilita One",
  description: "A fat, slightly narrow face with soft edges, known from mobile games.",
  category: "typography",
  keywords: ["mobile game", "fat", "cartoon", "one weight"],
  notes: [oneWeight],
  font: {
    family: "Lilita One",
    import: "Lilita_One",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/lilita-one",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Lilita+One",
  },
  about: {
    class: "display",
    scripts: ["Latin"],
    latinKb: 10,
    suits: "mobile games, stickers and big buttons",
    goesWith: [
      {
        font: "font-nunito",
        for: "text",
      },
      {
        font: "font-quicksand",
        for: "text",
      },
    ],
    copyright:
      "Copyright (c) 2011 Juan Montoreano (juan@remolacha.biz), with Reserved Font Name Lilita",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/lilitaone/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;

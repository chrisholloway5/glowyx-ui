import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-russo-one",
  title: "Russo One",
  description: "A wide, blunt sans for Latin and Cyrillic headlines and logos.",
  category: "typography",
  keywords: ["cyrillic", "russian", "esports", "logo", "one weight"],
  notes: [oneWeight],
  font: {
    family: "Russo One",
    import: "Russo_One",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/russo-one",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Russo+One",
  },
  about: {
    class: "display",
    scripts: ["Latin", "Cyrillic"],
    latinKb: 7,
    suits: "esports, motoring and Russian headlines",
    goesWith: [
      {
        font: "font-exo-2",
        for: "text",
      },
      {
        font: "font-open-sans",
        for: "text",
      },
    ],
    copyright:
      'Copyright (c) 2011-2012, Jovanny Lemonad (jovanny.ru), with Reserved Font Name "Russo"',
    licenceText: "https://github.com/google/fonts/blob/main/ofl/russoone/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;

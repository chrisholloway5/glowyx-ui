import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-poiret-one",
  title: "Poiret One",
  description: "Hairline circles with a touch of Art Deco, for titles of 40 px and more.",
  category: "typography",
  keywords: ["art deco", "thin", "1920s", "cocktail", "one weight"],
  notes: [oneWeight],
  font: {
    family: "Poiret One",
    import: "Poiret_One",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/poiret-one",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Poiret+One",
  },
  about: {
    class: "display",
    scripts: ["Latin", "Cyrillic"],
    latinKb: 17,
    suits: "bars, weddings and fashion titles",
    goesWith: [
      {
        font: "font-josefin-sans",
        for: "text",
      },
      {
        font: "font-raleway",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2011 The Poiret One Project Authors (https://github.com/alexeiva/poiretone)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/poiretone/OFL.txt",
  },
} as const satisfies Item;

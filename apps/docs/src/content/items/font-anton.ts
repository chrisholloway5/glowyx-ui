import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-anton",
  title: "Anton",
  description: "A single heavy, narrow weight after old adverts, for sale banners.",
  category: "typography",
  keywords: ["bold", "condensed", "poster", "sale", "banner"],
  notes: [oneWeight],
  font: {
    family: "Anton",
    import: "Anton",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/anton",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Anton",
  },
  about: {
    class: "display",
    scripts: ["Latin", "Vietnamese"],
    latinKb: 18,
    suits: "very large headlines and sale banners",
    goesWith: [
      {
        font: "font-work-sans",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2020 The Anton Project Authors (https://github.com/googlefonts/AntonFont.git)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/anton/OFL.txt",
  },
} as const satisfies Item;

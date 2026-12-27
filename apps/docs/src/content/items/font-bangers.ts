import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-bangers",
  title: "Bangers",
  description: "Slanted capitals from the covers of superhero comics, for a shout.",
  category: "typography",
  keywords: ["comic book", "superhero", "action", "one weight"],
  notes: [oneWeight],
  font: {
    family: "Bangers",
    import: "Bangers",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/bangers",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Bangers",
  },
  about: {
    class: "display",
    scripts: ["Latin", "Vietnamese"],
    latinKb: 23,
    suits: "comics, sound words and sale banners",
    goesWith: [
      {
        font: "font-comic-neue",
        for: "text",
      },
      {
        font: "font-open-sans",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2010 The Bangers Project Authors (https://github.com/googlefonts/bangers)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/bangers/OFL.txt",
  },
} as const satisfies Item;

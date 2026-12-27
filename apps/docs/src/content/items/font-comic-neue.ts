import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-comic-neue",
  title: "Comic Neue",
  description: "Comic Sans straightened out, with bold and slanted styles.",
  category: "typography",
  keywords: ["comic sans alternative", "casual", "school", "speech bubble"],
  font: {
    family: "Comic Neue",
    import: "Comic_Neue",
    variable: "--font-heading",
    fallback: "cursive",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/comic-neue",
    weights: ["400", "700"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Comic+Neue",
  },
  about: {
    class: "handwriting",
    scripts: ["Latin"],
    italic: true,
    latinKb: 19,
    suits: "schools, comics and informal notices",
    goesWith: [
      {
        font: "font-open-sans",
        for: "longer texts",
      },
      {
        font: "font-nunito",
        for: "longer texts",
      },
    ],
    copyright:
      "Copyright 2014 The Comic Neue Project Authors (https://github.com/crozynski/comicneue)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/comicneue/OFL.txt",
  },
} as const satisfies Item;

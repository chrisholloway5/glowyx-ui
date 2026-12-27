import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-special-elite",
  title: "Special Elite",
  description: "An inky old typewriter, with worn edges and uneven strikes.",
  category: "typography",
  keywords: ["typewriter", "grunge", "detective", "letter", "one weight"],
  notes: [oneWeight],
  font: {
    family: "Special Elite",
    import: "Special_Elite",
    variable: "--font-heading",
    fallback: "ui-serif, Georgia, serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/special-elite",
    weights: ["400"],
    subsets: ["latin"],
    licence: "Apache-2.0",
    source: "https://fonts.google.com/specimen/Special+Elite",
  },
  about: {
    class: "display",
    scripts: ["Latin"],
    latinKb: 53,
    suits: "detective stories, case files and letters",
    goesWith: [
      {
        font: "font-courier-prime",
        for: "text",
      },
      {
        font: "font-libre-baskerville",
        for: "text",
      },
    ],
    copyright:
      "Copyright (c) 2010 by Brian J. Bonislawsky DBA Astigmatic (AOETI). All rights reserved. Available under the Apache 2.0 licence. http://www.apache.org/licenses/LICENSE-2.0.html",
    licenceText: "https://github.com/google/fonts/blob/main/apache/specialelite/LICENSE.txt",
  },
} as const satisfies Item;

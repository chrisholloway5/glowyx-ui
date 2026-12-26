import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-ultra",
  title: "Ultra",
  description: "A very black slab in the manner of wood type, for one or two words.",
  category: "typography",
  keywords: ["wood type", "clarendon", "very bold", "poster", "one weight"],
  notes: [oneWeight],
  font: {
    family: "Ultra",
    import: "Ultra",
    variable: "--font-heading",
    fallback: "ui-serif, Georgia, serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/ultra",
    weights: ["400"],
    subsets: ["latin"],
    licence: "Apache-2.0",
    source: "https://fonts.google.com/specimen/Ultra",
  },
  about: {
    class: "slab",
    scripts: ["Latin"],
    latinKb: 12,
    suits: "posters, badges and single words",
    goesWith: [
      {
        font: "font-roboto-slab",
        for: "text",
      },
      {
        font: "font-work-sans",
        for: "text",
      },
    ],
    copyright:
      "Copyright (c) 2010 by Brian J. Bonislawsky DBA Astigmatic (AOETI). All rights reserved. Available under the Apache 2.0 licence. http://www.apache.org/licenses/LICENSE-2.0.html",
    licenceText: "https://github.com/google/fonts/blob/main/apache/ultra/LICENSE.txt",
  },
} as const satisfies Item;

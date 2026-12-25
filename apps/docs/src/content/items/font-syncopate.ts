import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-syncopate",
  title: "Syncopate",
  description: "Wide, thin letters in which small and capital share one height.",
  category: "typography",
  keywords: ["unicase", "wide", "fashion", "perfume"],
  font: {
    family: "Syncopate",
    import: "Syncopate",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/syncopate",
    weights: ["400", "700"],
    subsets: ["latin"],
    licence: "Apache-2.0",
    source: "https://fonts.google.com/specimen/Syncopate",
  },
  about: {
    class: "display",
    scripts: ["Latin"],
    latinKb: 32,
    suits: "fashion, perfume and short wordmarks",
    goesWith: [
      {
        font: "font-montserrat",
        for: "text",
      },
      {
        font: "font-mulish",
        for: "text",
      },
    ],
    copyright:
      "Copyright (c) 2010 by Brian J. Bonislawsky DBA Astigmatic (AOETI). All rights reserved. Available under the Apache 2.0 licence. http://www.apache.org/licenses/LICENSE-2.0.html",
    licenceText: "https://github.com/google/fonts/blob/main/apache/syncopate/LICENSE.txt",
  },
} as const satisfies Item;

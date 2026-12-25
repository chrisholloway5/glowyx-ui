import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-luckiest-guy",
  title: "Luckiest Guy",
  description: "Heavy, bouncing capitals after hand-lettered adverts of the 1950s.",
  category: "typography",
  keywords: ["comic", "cartoon", "1950s", "advert", "one weight"],
  notes: [oneWeight],
  font: {
    family: "Luckiest Guy",
    import: "Luckiest_Guy",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/luckiest-guy",
    weights: ["400"],
    subsets: ["latin"],
    licence: "Apache-2.0",
    source: "https://fonts.google.com/specimen/Luckiest+Guy",
  },
  about: {
    class: "display",
    scripts: ["Latin"],
    latinKb: 17,
    suits: "comics, sales and children's videos",
    goesWith: [
      {
        font: "font-nunito",
        for: "text",
      },
      {
        font: "font-comic-neue",
        for: "text",
      },
    ],
    copyright:
      "Copyright (c) 2010 by Brian J. Bonislawsky DBA Astigmatic (AOETI). All rights reserved. Available under the Apache 2.0 licence. http://www.apache.org/licenses/LICENSE-2.0.html",
    licenceText: "https://github.com/google/fonts/blob/main/apache/luckiestguy/LICENSE.txt",
  },
} as const satisfies Item;

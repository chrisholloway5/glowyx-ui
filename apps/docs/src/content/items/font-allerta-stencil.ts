import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-allerta-stencil",
  title: "Allerta Stencil",
  description: "A clear sign sans with stencil cuts, still easy to read from afar.",
  category: "typography",
  keywords: ["stencil", "signage", "crate", "warehouse", "one weight"],
  notes: [oneWeight],
  font: {
    family: "Allerta Stencil",
    import: "Allerta_Stencil",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/allerta-stencil",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Allerta+Stencil",
  },
  about: {
    class: "display",
    scripts: ["Latin"],
    latinKb: 8,
    suits: "crates, warehouses and door signs",
    goesWith: [
      {
        font: "font-overpass",
        for: "text",
      },
      {
        font: "font-roboto-condensed",
        for: "text",
      },
    ],
    copyright:
      "Copyright (c) 2010, Matt McInerney (matt@pixelspread.com), with Reserved Font Name Allerta.",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/allertastencil/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;

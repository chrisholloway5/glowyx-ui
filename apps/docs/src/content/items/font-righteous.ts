import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-righteous",
  title: "Righteous",
  description: "Rounded Art Deco letters after a Hungarian poster, with a full lower case.",
  category: "typography",
  keywords: ["art deco", "retro", "hungarian poster", "one weight"],
  notes: [oneWeight],
  font: {
    family: "Righteous",
    import: "Righteous",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/righteous",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Righteous",
  },
  about: {
    class: "display",
    scripts: ["Latin"],
    latinKb: 10,
    suits: "retro brands, diners and music",
    goesWith: [
      {
        font: "font-poppins",
        for: "text",
      },
      {
        font: "font-open-sans",
        for: "text",
      },
    ],
    copyright:
      'Copyright (c) 2011 by Brian J. Bonislawsky DBA Astigmatic (AOETI) (astigma@astigmatic.com), with Reserved Font Names "Righteous"',
    licenceText: "https://github.com/google/fonts/blob/main/ofl/righteous/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;

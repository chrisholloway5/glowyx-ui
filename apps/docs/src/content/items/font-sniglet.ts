import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-sniglet",
  title: "Sniglet",
  description: "A plump, round face for children's headings, in regular and extra bold.",
  category: "typography",
  keywords: ["rounded", "kids", "plump", "cartoon"],
  font: {
    family: "Sniglet",
    import: "Sniglet",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/sniglet",
    weights: ["400", "800"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Sniglet",
  },
  about: {
    class: "display",
    scripts: ["Latin"],
    latinKb: 24,
    suits: "children's sites, pets and games",
    goesWith: [
      {
        font: "font-nunito",
        for: "text",
      },
      {
        font: "font-varela-round",
        for: "text",
      },
    ],
    copyright:
      "Copyright (c) 2008, Haley Fiege (haley@kingdomofawesome.com), Copyright (c) 2012, Brenda Gallo (gbrenda1987@gmail.com), Copyright (c) 2013, Pablo Impallari (www.impallari.com|impallari@gmail.com)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/sniglet/OFL.txt",
  },
} as const satisfies Item;

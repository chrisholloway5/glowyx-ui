import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-david-libre",
  title: "David Libre",
  description: "The open David, a light and even Hebrew text face from the 1950s.",
  category: "typography",
  keywords: ["hebrew font", "david", "book", "document", "rtl"],
  font: {
    family: "David Libre",
    import: "David_Libre",
    variable: "--font-hebrew",
    fallback: "ui-serif, Georgia, serif",
    selector: '[lang|="he"], [lang|="he"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/david-libre",
    weights: ["400", "500", "700"],
    subsets: ["hebrew", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/David+Libre",
  },
  about: {
    class: "serif",
    scripts: ["Hebrew", "Latin", "Vietnamese"],
    languages: ["he"],
    latinKb: 24,
    suits: "Hebrew books, letters and official papers",
    goesWith: [
      {
        font: "font-assistant",
        for: "headings",
      },
      {
        font: "font-noto-sans-hebrew",
        for: "the interface",
      },
    ],
    copyright:
      'Copyright 2016 The David Libre Project Authors (https://github.com/meirsadan/david-libre), with reserved font name "Hadash", "Gentium" and \'SIL\'.',
    licenceText: "https://github.com/google/fonts/blob/main/ofl/davidlibre/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;

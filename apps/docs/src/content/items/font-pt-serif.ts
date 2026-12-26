import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-pt-serif",
  title: "PT Serif",
  description: "The reading partner of PT Sans, with sturdy slabs for Cyrillic and Latin.",
  category: "typography",
  keywords: ["paratype", "cyrillic", "russian", "news"],
  font: {
    family: "PT Serif",
    import: "PT_Serif",
    variable: "--font-serif",
    fallback: "ui-serif, Georgia, serif",
    dependency: "@fontsource/pt-serif",
    weights: ["400", "700"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/PT+Serif",
  },
  about: {
    class: "serif",
    scripts: ["Latin", "Cyrillic"],
    italic: true,
    latinKb: 32,
    suits: "articles and books in Russian and English",
    goesWith: [
      {
        font: "font-pt-sans",
        for: "headings",
      },
      {
        font: "font-pt-mono",
        for: "code",
      },
    ],
    copyright:
      'Copyright (c) 2010, ParaType Ltd. (http://www.paratype.com/public), with Reserved Font Names "PT Sans", "PT Serif" and "ParaType".',
    licenceText: "https://github.com/google/fonts/blob/main/ofl/ptserif/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;

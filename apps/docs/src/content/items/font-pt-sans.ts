import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-pt-sans",
  title: "PT Sans",
  description: "A sans made for the languages of Russia, clear on signs, forms and screens.",
  category: "typography",
  keywords: ["paratype", "cyrillic", "russian", "public service"],
  font: {
    family: "PT Sans",
    import: "PT_Sans",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource/pt-sans",
    weights: ["400", "700"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/PT+Sans",
  },
  about: {
    class: "sans",
    scripts: ["Latin", "Cyrillic"],
    italic: true,
    latinKb: 44,
    suits: "public services and texts in Cyrillic languages",
    goesWith: [
      {
        font: "font-roboto-mono",
        for: "code",
      },
      {
        font: "font-playfair-display",
        for: "headings",
      },
    ],
    copyright:
      'Copyright (c) 2010, ParaType Ltd. (http://www.paratype.com/public), with Reserved Font Names "PT Sans" and "ParaType".',
    licenceText: "https://github.com/google/fonts/blob/main/ofl/ptsans/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;

import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-scheherazade-new",
  title: "Scheherazade New",
  description: "A traditional naskh with every Arabic letter, also for African languages.",
  category: "typography",
  keywords: ["arabic font", "naskh", "quran", "african languages", "sil", "rtl"],
  font: {
    family: "Scheherazade New",
    import: "Scheherazade_New",
    variable: "--font-arabic",
    fallback: "ui-serif, Georgia, serif",
    selector:
      '[lang|="ar"], [lang|="fa"], [lang|="ar"] :is(h1, h2, h3, h4, h5, h6), [lang|="fa"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/scheherazade-new",
    weights: ["400", "500", "600", "700"],
    subsets: ["arabic", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Scheherazade+New",
  },
  about: {
    class: "serif",
    scripts: ["Arabic", "Latin"],
    languages: ["ar", "fa"],
    latinKb: 13,
    suits: "scripture, dictionaries and vocalised texts",
    goesWith: [
      {
        font: "font-gentium-plus",
        for: "Latin letters",
      },
      {
        font: "font-noto-sans-arabic",
        for: "the interface",
      },
    ],
    copyright:
      'Copyright (c) 1994-2026, SIL Global (https://www.sil.org/), with Reserved Font Names "Scheherazade" and "SIL".',
    licenceText: "https://github.com/google/fonts/blob/main/ofl/scheherazadenew/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;

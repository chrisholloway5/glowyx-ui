import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-lateef",
  title: "Lateef",
  description: "A light, sloping Arabic for Sindhi and other languages of South Asia.",
  category: "typography",
  keywords: ["sindhi", "arabic font", "naskh", "south asia", "sil", "rtl"],
  font: {
    family: "Lateef",
    import: "Lateef",
    variable: "--font-arabic",
    fallback: "ui-serif, Georgia, serif",
    selector:
      '[lang|="sd"], [lang|="ar"], [lang|="sd"] :is(h1, h2, h3, h4, h5, h6), [lang|="ar"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/lateef",
    weights: ["400", "500", "600", "700"],
    subsets: ["arabic", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Lateef",
  },
  about: {
    class: "serif",
    scripts: ["Arabic", "Latin"],
    languages: ["sd", "ar"],
    latinKb: 12,
    suits: "texts in Sindhi and other South Asian languages",
    goesWith: [
      {
        font: "font-gentium-plus",
        for: "Latin letters",
      },
      {
        font: "font-scheherazade-new",
        for: "Arabic beside it",
      },
    ],
    copyright:
      'Copyright (c) 1994-2025, SIL Global (https://www.sil.org/), with Reserved Font Names "Lateef" and "SIL". Latin glyphs copyright (c) 2018 The Crimson Pro Project Authors (https://github.com/Fonthausen/CrimsonPro)',
    licenceText: "https://github.com/google/fonts/blob/main/ofl/lateef/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;

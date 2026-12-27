import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-gentium-plus",
  title: "Gentium Plus",
  description: "A serif for nearly every language in Latin, Greek or Cyrillic letters.",
  category: "typography",
  keywords: ["linguistics", "phonetic", "ipa", "greek", "translation", "sil"],
  font: {
    family: "Gentium Plus",
    import: "Gentium_Plus",
    variable: "--font-serif",
    fallback: "ui-serif, Georgia, serif",
    dependency: "@fontsource/gentium-plus",
    weights: ["400", "700"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Gentium+Plus",
  },
  about: {
    class: "serif",
    scripts: ["Latin", "Cyrillic", "Greek", "Vietnamese"],
    italic: true,
    latinKb: 22,
    suits: "dictionaries, phonetics and rare languages",
    goesWith: [
      {
        font: "font-andika",
        for: "lessons",
      },
      {
        font: "font-noto-sans",
        for: "captions",
      },
    ],
    copyright:
      'Copyright (c) 2003-2022 SIL International (http://www.sil.org/), with Reserved Font Names "Gentium" and "SIL".',
    licenceText: "https://github.com/google/fonts/blob/main/ofl/gentiumplus/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;

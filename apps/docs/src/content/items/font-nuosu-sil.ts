import type { Item } from "../item.ts";
import { noBold } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-nuosu-sil",
  title: "Nuosu SIL",
  description: "The Yi syllabary of Sichuan, over a thousand signs of even line.",
  category: "typography",
  keywords: ["yi font", "nuosu", "sichuan", "syllabary", "sil", "one weight"],
  notes: [noBold],
  font: {
    family: "Nuosu SIL",
    import: "Nuosu_SIL",
    variable: "--font-yi",
    fallback: "ui-serif, Georgia, serif",
    selector: '[lang|="ii"], [lang|="ii"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/nuosu-sil",
    weights: ["400"],
    subsets: ["yi", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Nuosu+SIL",
  },
  about: {
    class: "serif",
    scripts: ["Yi", "Latin"],
    languages: ["ii"],
    latinKb: 13,
    suits: "texts and lessons in Nuosu",
    goesWith: [
      {
        font: "font-noto-sans-sc",
        for: "Chinese beside it",
      },
      {
        font: "font-gentium-plus",
        for: "Latin letters",
      },
    ],
    copyright:
      'Copyright (c) 1999-2022 SIL International (http://www.sil.org) with Reserved Font Names "Nuosu" and "SIL".',
    licenceText: "https://github.com/google/fonts/blob/main/ofl/nuosusil/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;

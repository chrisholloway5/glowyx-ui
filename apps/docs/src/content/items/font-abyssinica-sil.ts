import type { Item } from "../item.ts";
import { noBold } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-abyssinica-sil",
  title: "Abyssinica SIL",
  description: "A calligraphic Ethiopic, after the broad pen of the scribes.",
  category: "typography",
  keywords: ["amharic font", "tigrinya", "calligraphic", "sil", "one weight"],
  notes: [noBold],
  font: {
    family: "Abyssinica SIL",
    import: "Abyssinica_SIL",
    variable: "--font-ethiopic",
    fallback: "ui-serif, Georgia, serif",
    selector:
      '[lang|="am"], [lang|="ti"], [lang|="am"] :is(h1, h2, h3, h4, h5, h6), [lang|="ti"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/abyssinica-sil",
    weights: ["400"],
    subsets: ["ethiopic", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Abyssinica+SIL",
  },
  about: {
    class: "serif",
    scripts: ["Ethiopic", "Latin"],
    languages: ["am", "ti"],
    latinKb: 13,
    suits: "books, scripture and poems in Amharic",
    goesWith: [
      {
        font: "font-noto-sans-ethiopic",
        for: "the interface",
      },
      {
        font: "font-gentium-plus",
        for: "Latin letters",
      },
    ],
    copyright:
      'This Font Software is Copyright (c) 2000-2024, SIL Global (https://www.sil.org/) with Reserved Font Names "Abyssinica" and "SIL". Modern Gurage glyphs Copyright (c) 2021-2022 The Ge\'ez Frontier Foundation.',
    licenceText: "https://github.com/google/fonts/blob/main/ofl/abyssinicasil/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;

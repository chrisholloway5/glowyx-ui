import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-reem-kufi",
  title: "Reem Kufi",
  description: "A display kufi after the masters of early Quran manuscripts.",
  category: "typography",
  keywords: ["arabic font", "kufic", "calligraphy", "title", "rtl"],
  font: {
    family: "Reem Kufi",
    import: "Reem_Kufi",
    variable: "--font-arabic",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="ar"], [lang|="ar"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/reem-kufi",
    subsets: ["arabic", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Reem+Kufi",
  },
  about: {
    class: "display",
    scripts: ["Arabic", "Latin", "Vietnamese"],
    languages: ["ar"],
    axes: [
      {
        tag: "wght",
        min: 400,
        max: 700,
        default: 400,
      },
    ],
    latinKb: 20,
    suits: "titles, museums and Ramadan greetings",
    goesWith: [
      {
        font: "font-amiri",
        for: "text",
      },
      {
        font: "font-josefin-sans",
        for: "Latin letters",
      },
    ],
    copyright:
      'Copyright 2015-2022 The Reem Kufi Project Authors (https://github.com/aliftype/reem-kufi), with Reserved Font Name "Josefin Sans".',
    licenceText: "https://github.com/google/fonts/blob/main/ofl/reemkufi/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;

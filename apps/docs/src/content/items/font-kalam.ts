import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-kalam",
  title: "Kalam",
  description: "A pen hand for notes and comics in English and Hindi.",
  category: "typography",
  keywords: ["handwritten", "hindi", "devanagari", "notes", "comic"],
  font: {
    family: "Kalam",
    import: "Kalam",
    variable: "--font-heading",
    fallback: "cursive",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/kalam",
    weights: ["400", "700"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Kalam",
  },
  about: {
    class: "handwriting",
    scripts: ["Latin", "Devanagari"],
    latinKb: 22,
    suits: "notes and comics in Hindi and English",
    goesWith: [
      {
        font: "font-mukta",
        for: "text",
      },
    ],
    copyright: "Copyright (c) 2014, Indian Type Foundry (info@indiantypefoundry.com).",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/kalam/OFL.txt",
  },
} as const satisfies Item;

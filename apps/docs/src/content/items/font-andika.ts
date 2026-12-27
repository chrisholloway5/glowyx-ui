import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-andika",
  title: "Andika",
  description:
    "A sans for people who learn to read, whose b, d, p and q each have their own shape.",
  category: "typography",
  keywords: ["literacy", "learning to read", "dyslexia", "school", "sil"],
  font: {
    family: "Andika",
    import: "Andika",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource/andika",
    weights: ["400", "700"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Andika",
  },
  about: {
    class: "sans",
    scripts: ["Latin", "Cyrillic", "Vietnamese"],
    italic: true,
    latinKb: 19,
    suits: "first readers, schools and literacy programmes",
    goesWith: [
      {
        font: "font-lexend",
        for: "headings",
      },
      {
        font: "font-atkinson-hyperlegible-next",
        for: "text for adults",
      },
    ],
    copyright:
      'Copyright (c) 2004-2022 SIL International (http://www.sil.org/) with Reserved Font Names "Andika" and "SIL".',
    licenceText: "https://github.com/google/fonts/blob/main/ofl/andika/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;

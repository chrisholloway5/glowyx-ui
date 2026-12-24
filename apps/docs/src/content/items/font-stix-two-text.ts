import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-stix-two-text",
  title: "STIX Two Text",
  description: "A serif for science, with the signs and letters that papers need.",
  category: "typography",
  keywords: ["science", "paper", "thesis", "times alternative", "academic"],
  font: {
    family: "STIX Two Text",
    import: "STIX_Two_Text",
    variable: "--font-serif",
    fallback: "ui-serif, Georgia, serif",
    dependency: "@fontsource-variable/stix-two-text",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/STIX+Two+Text",
  },
  about: {
    class: "serif",
    scripts: ["Latin", "Cyrillic", "Greek", "Vietnamese"],
    axes: [
      {
        tag: "wght",
        min: 400,
        max: 700,
        default: 400,
      },
    ],
    italic: true,
    latinKb: 28,
    suits: "papers, theses and text beside formulas",
    goesWith: [
      {
        font: "font-stix-two-math",
        for: "formulas",
      },
    ],
    copyright:
      'Copyright 2001-2021 The STIX Fonts Project Authors (https://github.com/stipub/stixfonts), with Reserved Font Name "TM Math". STIX Fonts™ is a trademark of The Institute of Electrical and Electronics Engineers, Inc.',
    licenceText: "https://github.com/google/fonts/blob/main/ofl/stixtwotext/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;

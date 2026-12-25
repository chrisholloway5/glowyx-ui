import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-cardo",
  title: "Cardo",
  description: "An old-style serif for classicists, with ancient Greek and Hebrew.",
  category: "typography",
  keywords: ["bembo", "classics", "bible", "medieval", "polytonic greek"],
  font: {
    family: "Cardo",
    import: "Cardo",
    variable: "--font-serif",
    fallback: "ui-serif, Georgia, serif",
    dependency: "@fontsource/cardo",
    weights: ["400", "700"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Cardo",
  },
  about: {
    class: "serif",
    scripts: ["Latin", "Greek", "Hebrew"],
    italic: true,
    latinKb: 16,
    suits: "editions of old texts, theology and linguistics",
    goesWith: [
      {
        font: "font-noto-sans",
        for: "notes",
      },
      {
        font: "font-gentium-plus",
        for: "phonetic signs",
      },
    ],
    copyright: "Copyright (c) 2002-2011, David J. Perry (hospes02@scholarsfonts.net)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/cardo/OFL.txt",
  },
} as const satisfies Item;

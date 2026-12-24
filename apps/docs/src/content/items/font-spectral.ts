import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-spectral",
  title: "Spectral",
  description: "A light, elegant text serif for essays and quiet pages.",
  category: "typography",
  keywords: ["essay", "elegant", "culture", "reading"],
  font: {
    family: "Spectral",
    import: "Spectral",
    variable: "--font-serif",
    fallback: "ui-serif, Georgia, serif",
    dependency: "@fontsource/spectral",
    weights: ["400", "500", "600", "700"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Spectral",
  },
  about: {
    class: "serif",
    scripts: ["Latin", "Cyrillic", "Vietnamese"],
    italic: true,
    latinKb: 21,
    suits: "essays, culture and quiet pages",
    goesWith: [
      {
        font: "font-work-sans",
        for: "the interface",
      },
    ],
    copyright:
      "Copyright 2017 The Spectral Project Authors (https://github.com/productiontype/Spectral)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/spectral/OFL.txt",
  },
} as const satisfies Item;

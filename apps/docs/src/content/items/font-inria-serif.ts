import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-inria-serif",
  title: "Inria Serif",
  description: "A French research institute's serif, geometric in its curves, sharp in its cuts.",
  category: "typography",
  keywords: ["research", "french", "science", "institute"],
  font: {
    family: "Inria Serif",
    import: "Inria_Serif",
    variable: "--font-serif",
    fallback: "ui-serif, Georgia, serif",
    dependency: "@fontsource/inria-serif",
    weights: ["400", "700"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Inria+Serif",
  },
  about: {
    class: "serif",
    scripts: ["Latin"],
    italic: true,
    latinKb: 24,
    suits: "research news, science and annual reports",
    goesWith: [
      {
        font: "font-ibm-plex-sans",
        for: "captions",
      },
      {
        font: "font-space-mono",
        for: "labels",
      },
    ],
    copyright:
      "Copyright 2017 The Inria Serif Project Authors (https://github.com/BlackFoundryCom/InriaFonts)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/inriaserif/OFL.txt",
  },
} as const satisfies Item;

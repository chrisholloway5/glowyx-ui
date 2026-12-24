import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-ibm-plex-mono",
  title: "IBM Plex Mono",
  description: "A code font with typewriter details and an italic of its own.",
  category: "typography",
  keywords: ["ibm", "plex mono", "code font", "typewriter"],
  font: {
    family: "IBM Plex Mono",
    import: "IBM_Plex_Mono",
    variable: "--font-mono",
    fallback: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
    selector: "code, kbd, pre, samp",
    dependency: "@fontsource/ibm-plex-mono",
    weights: ["400", "500", "600", "700"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/IBM+Plex+Mono",
  },
  about: {
    class: "mono",
    scripts: ["Latin", "Cyrillic", "Vietnamese"],
    italic: true,
    latinKb: 15,
    suits: "code, quotes from data and labels",
    goesWith: [
      {
        font: "font-ibm-plex-sans",
        for: "the interface",
      },
    ],
    copyright: 'Copyright © 2017 IBM Corp. with Reserved Font Name "Plex"',
    licenceText: "https://github.com/google/fonts/blob/main/ofl/ibmplexmono/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;

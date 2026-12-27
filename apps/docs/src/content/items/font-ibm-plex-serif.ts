import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-ibm-plex-serif",
  title: "IBM Plex Serif",
  description: "A serif with an engineer's squared details, for reports and long documentation.",
  category: "typography",
  keywords: ["ibm", "plex", "report", "documentation"],
  font: {
    family: "IBM Plex Serif",
    import: "IBM_Plex_Serif",
    variable: "--font-serif",
    fallback: "ui-serif, Georgia, serif",
    dependency: "@fontsource/ibm-plex-serif",
    weights: ["400", "500", "600", "700"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/IBM+Plex+Serif",
  },
  about: {
    class: "serif",
    scripts: ["Latin", "Cyrillic", "Vietnamese"],
    italic: true,
    latinKb: 19,
    suits: "reports, papers and technical essays",
    goesWith: [
      {
        font: "font-ibm-plex-sans",
        for: "headings",
      },
      {
        font: "font-ibm-plex-mono",
        for: "code",
      },
    ],
    copyright: 'Copyright © 2017 IBM Corp. with Reserved Font Name "Plex"',
    licenceText: "https://github.com/google/fonts/blob/main/ofl/ibmplexserif/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;

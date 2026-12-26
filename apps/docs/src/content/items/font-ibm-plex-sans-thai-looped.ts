import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-ibm-plex-sans-thai-looped",
  title: "IBM Plex Sans Thai Looped",
  description: "Plex for Thai with full loops, the form that long texts are read in.",
  category: "typography",
  keywords: ["thai font", "looped", "ibm plex", "enterprise"],
  font: {
    family: "IBM Plex Sans Thai Looped",
    import: "IBM_Plex_Sans_Thai_Looped",
    variable: "--font-thai",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="th"], [lang|="th"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/ibm-plex-sans-thai-looped",
    weights: ["400", "500", "600", "700"],
    subsets: ["thai", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/IBM+Plex+Sans+Thai+Looped",
  },
  about: {
    class: "sans",
    scripts: ["Thai", "Latin"],
    languages: ["th"],
    latinKb: 17,
    suits: "reports, documents and tools in Thai",
    goesWith: [
      {
        font: "font-ibm-plex-sans",
        for: "Latin letters",
      },
      {
        font: "font-prompt",
        for: "headings",
      },
    ],
    copyright: 'Copyright © 2017 IBM Corp. with Reserved Font Name "Plex"',
    licenceText: "https://github.com/google/fonts/blob/main/ofl/ibmplexsansthailooped/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;

import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-ibm-plex-sans-arabic",
  title: "IBM Plex Sans Arabic",
  description: "The Arabic companion to IBM Plex Sans, for tools in two languages.",
  category: "typography",
  keywords: ["arabic font", "ibm", "plex", "enterprise", "rtl"],
  font: {
    family: "IBM Plex Sans Arabic",
    import: "IBM_Plex_Sans_Arabic",
    variable: "--font-arabic",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="ar"], [lang|="ar"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/ibm-plex-sans-arabic",
    weights: ["400", "500", "600", "700"],
    subsets: ["arabic", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/IBM+Plex+Sans+Arabic",
  },
  about: {
    class: "sans",
    scripts: ["Arabic", "Latin"],
    languages: ["ar"],
    latinKb: 19,
    suits: "enterprise tools in Arabic and English",
    goesWith: [
      {
        font: "font-ibm-plex-sans",
        for: "Latin letters",
      },
    ],
    copyright: 'Copyright © 2017 IBM Corp. with Reserved Font Name "Plex"',
    licenceText: "https://github.com/google/fonts/blob/main/ofl/ibmplexsansarabic/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;

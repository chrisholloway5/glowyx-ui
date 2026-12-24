import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-ibm-plex-sans",
  title: "IBM Plex Sans",
  description:
    "An engineered sans with squared details, for enterprise tools and technical writing.",
  category: "typography",
  keywords: ["ibm", "plex", "enterprise", "technical writing"],
  font: {
    family: "IBM Plex Sans",
    import: "IBM_Plex_Sans",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource-variable/ibm-plex-sans",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/IBM+Plex+Sans",
  },
  about: {
    class: "sans",
    scripts: ["Latin", "Cyrillic", "Greek", "Vietnamese"],
    axes: [
      {
        tag: "wdth",
        min: 75,
        max: 100,
        default: 100,
      },
      {
        tag: "wght",
        min: 100,
        max: 700,
        default: 400,
      },
    ],
    axesCss: "wdth.css",
    italic: true,
    latinKb: 45,
    suits: "enterprise tools and technical writing",
    goesWith: [
      {
        font: "font-ibm-plex-mono",
        for: "code",
      },
      {
        font: "font-ibm-plex-sans-arabic",
        for: "Arabic",
      },
    ],
    copyright: 'Copyright © 2017 IBM Corp. with Reserved Font Name "Plex"',
    licenceText: "https://github.com/google/fonts/blob/main/ofl/ibmplexsans/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;

import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-pairing-enterprise",
  title: "Enterprise Pairing",
  description: "IBM Plex for text, code and Arabic, for large tools and reports.",
  category: "typography",
  keywords: ["enterprise", "arabic", "ibm", "report"],
  needs: ["font-ibm-plex-sans", "font-ibm-plex-sans-arabic", "font-ibm-plex-mono"],
  notes: [
    {
      id: "fonts",
      title: "Its fonts",
      text: "IBM Plex Sans is for headings and text, IBM Plex Sans Arabic for Arabic, IBM Plex Mono for code. It suits large tools and reports.",
    },
  ],
  font: {
    family: "IBM Plex Sans",
    import: "IBM_Plex_Sans",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource-variable/ibm-plex-sans",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/IBM+Plex+Sans",
  },
  pairing: {
    heading: "font-ibm-plex-sans",
    body: "font-ibm-plex-sans",
    mono: "font-ibm-plex-mono",
    arabic: "font-ibm-plex-sans-arabic",
  },
} as const satisfies Item;

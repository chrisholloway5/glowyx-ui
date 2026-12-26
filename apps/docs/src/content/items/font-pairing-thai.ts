import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-pairing-thai",
  title: "Thai Pairing",
  description: "IBM Plex with its own Thai, whose loops help the eye in small text.",
  category: "typography",
  keywords: ["thai", "looped", "enterprise", "form"],
  needs: ["font-ibm-plex-sans", "font-ibm-plex-sans-thai-looped", "font-ibm-plex-mono"],
  notes: [
    {
      id: "fonts",
      title: "Its fonts",
      text: "IBM Plex Sans is for headings and text, IBM Plex Sans Thai Looped for Thai, IBM Plex Mono for code. It suits tools, banks and forms in Thai.",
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
    script: "font-ibm-plex-sans-thai-looped",
  },
} as const satisfies Item;

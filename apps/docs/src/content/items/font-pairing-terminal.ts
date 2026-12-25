import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-pairing-terminal",
  title: "Terminal Pairing",
  description: "Letters of a 1980s terminal over Plex, which remembers the typewriter.",
  category: "typography",
  keywords: ["retro computing", "command line", "hacker", "mono"],
  needs: ["font-ibm-plex-sans", "font-ibm-plex-mono"],
  notes: [
    {
      id: "fonts",
      title: "Its fonts",
      text: "VT323 is for headings, IBM Plex Sans for text, IBM Plex Mono for code. It suits hacker events, command lines and old computers.",
    },
    oneWeight,
  ],
  font: {
    family: "VT323",
    import: "VT323",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/vt323",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/VT323",
  },
  pairing: {
    heading: "font-vt323",
    body: "font-ibm-plex-sans",
    mono: "font-ibm-plex-mono",
  },
} as const satisfies Item;

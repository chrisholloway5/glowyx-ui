import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-pairing-launch",
  title: "Launch Pairing",
  description: "A narrow serif headline over its sister sans, for landing pages.",
  category: "typography",
  keywords: ["landing page", "launch", "instrument", "serif and sans"],
  needs: ["font-instrument-sans", "font-geist-mono"],
  notes: [
    {
      id: "fonts",
      title: "Its fonts",
      text: "Instrument Serif is for headings, Instrument Sans for text, Geist Mono for code. It suits landing pages and new products.",
    },
    oneWeight,
  ],
  font: {
    family: "Instrument Serif",
    import: "Instrument_Serif",
    variable: "--font-heading",
    fallback: "ui-serif, Georgia, serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/instrument-serif",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Instrument+Serif",
  },
  pairing: {
    heading: "font-instrument-serif",
    body: "font-instrument-sans",
    mono: "font-geist-mono",
  },
} as const satisfies Item;

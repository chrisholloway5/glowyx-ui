import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-pairing-public",
  title: "Public Pairing",
  description: "Slab titles over a neutral sans, for public services and reports.",
  category: "typography",
  keywords: ["government", "public service", "report", "slab and sans"],
  needs: ["font-public-sans", "font-source-code-pro"],
  notes: [
    {
      id: "fonts",
      title: "Its fonts",
      text: "Zilla Slab is for headings, Public Sans for text, Source Code Pro for code. It suits public services and reports.",
    },
  ],
  font: {
    family: "Zilla Slab",
    import: "Zilla_Slab",
    variable: "--font-heading",
    fallback: "ui-serif, Georgia, serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/zilla-slab",
    weights: ["400", "500", "600", "700"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Zilla+Slab",
  },
  pairing: {
    heading: "font-zilla-slab",
    body: "font-public-sans",
    mono: "font-source-code-pro",
  },
} as const satisfies Item;

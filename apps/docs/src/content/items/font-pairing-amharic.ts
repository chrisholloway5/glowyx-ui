import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-pairing-amharic",
  title: "Amharic Pairing",
  description: "Gentium and Abyssinica, two book faces from SIL that keep the stroke of a pen.",
  category: "typography",
  keywords: ["amharic", "tigrinya", "ethiopic", "book"],
  needs: ["font-gentium-plus", "font-abyssinica-sil", "font-fira-mono"],
  notes: [
    {
      id: "fonts",
      title: "Its fonts",
      text: "Gentium Plus is for headings and text, Abyssinica SIL for Ethiopic, Fira Mono for code. It suits books, dictionaries and scripture in Amharic.",
    },
    {
      id: "one-weight",
      title: "One weight",
      text: "Abyssinica SIL has no bold. Where a heading or a strong word asks for it, the browser thickens the letters itself, which looks smudged. This keeps them as they were drawn.",
      code: ":lang(am),\n:lang(ti) {\n  font-synthesis-weight: none;\n}",
      lang: "css",
    },
  ],
  font: {
    family: "Gentium Plus",
    import: "Gentium_Plus",
    variable: "--font-heading",
    fallback: "ui-serif, Georgia, serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/gentium-plus",
    weights: ["400", "700"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Gentium+Plus",
  },
  pairing: {
    heading: "font-gentium-plus",
    body: "font-gentium-plus",
    mono: "font-fira-mono",
    script: "font-abyssinica-sil",
  },
} as const satisfies Item;

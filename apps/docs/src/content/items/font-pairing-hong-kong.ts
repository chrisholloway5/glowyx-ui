import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-pairing-hong-kong",
  title: "Hong Kong Pairing",
  description: "Source Sans with Chiron Hei, a Hong Kong cut of the Chinese made to go with it.",
  category: "typography",
  keywords: ["chinese", "cantonese", "traditional chinese", "service"],
  needs: ["font-source-sans-3", "font-chiron-hei-hk", "font-source-code-pro"],
  notes: [
    {
      id: "fonts",
      title: "Its fonts",
      text: "Source Sans 3 is for headings and text, Chiron Hei HK for Traditional Chinese, Source Code Pro for code. It suits services, shops and news in Hong Kong.",
    },
  ],
  font: {
    family: "Source Sans 3",
    import: "Source_Sans_3",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource-variable/source-sans-3",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Source+Sans+3",
  },
  pairing: {
    heading: "font-source-sans-3",
    body: "font-source-sans-3",
    mono: "font-source-code-pro",
    script: "font-chiron-hei-hk",
  },
} as const satisfies Item;

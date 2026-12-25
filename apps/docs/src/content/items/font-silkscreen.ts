import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-silkscreen",
  title: "Silkscreen",
  description: "Tiny pixel capitals from the early web, made for labels of 8 px.",
  category: "typography",
  keywords: ["pixel font", "web 1999", "button", "tiny capitals"],
  font: {
    family: "Silkscreen",
    import: "Silkscreen",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/silkscreen",
    weights: ["400", "700"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Silkscreen",
  },
  about: {
    class: "display",
    scripts: ["Latin"],
    latinKb: 8,
    suits: "retro buttons, pixel art and game scores",
    goesWith: [
      {
        font: "font-space-mono",
        for: "text",
      },
      {
        font: "font-pixelify-sans",
        for: "headings",
      },
    ],
    copyright:
      "Copyright 2001 The Silkscreen Project Authors (https://github.com/googlefonts/silkscreen)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/silkscreen/OFL.txt",
  },
} as const satisfies Item;

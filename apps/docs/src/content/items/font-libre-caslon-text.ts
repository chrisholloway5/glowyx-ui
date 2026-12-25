import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-libre-caslon-text",
  title: "Libre Caslon Text",
  description: "Caslon tuned for body text at 16 px, with a high x-height.",
  category: "typography",
  keywords: ["caslon", "book", "american", "history"],
  font: {
    family: "Libre Caslon Text",
    import: "Libre_Caslon_Text",
    variable: "--font-serif",
    fallback: "ui-serif, Georgia, serif",
    dependency: "@fontsource/libre-caslon-text",
    weights: ["400", "700"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Libre+Caslon+Text",
  },
  about: {
    class: "serif",
    scripts: ["Latin"],
    italic: true,
    latinKb: 22,
    suits: "history, law and essays",
    goesWith: [
      {
        font: "font-libre-franklin",
        for: "headings",
      },
      {
        font: "font-public-sans",
        for: "captions",
      },
    ],
    copyright:
      "Copyright 2018 The Libre Caslon Text Project Authors (https://github.com/thundernixon/Libre-Caslon)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/librecaslontext/OFL.txt",
  },
} as const satisfies Item;
